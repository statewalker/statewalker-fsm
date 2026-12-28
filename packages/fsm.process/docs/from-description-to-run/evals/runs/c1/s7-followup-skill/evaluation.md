# Evaluation: s7-followup-skill, iteration c1 (Formalize3)

The library was compiled from `model.json`; no session wrote it. Everything below was rerun on fresh copies (`a`, `b`, and `c` for the real agents) with a frozen copy of the scripts.

**Total: 21 / 24. C9: fail.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `validate --strict`: `valid: Followup, Gate, Lane, Release`, no warnings; `check.sh`: `validate: ok; build: ok`. The MAPPING lint prints 5 "joins two facts" lines, counted under C5. |
| C2 | 2 | 70 of 70 scripted paths `PASS` on both copies, but only with `CHECK_LAYERS=0`: the plain `check.sh` exits 1 (`LAYERS FAILED … the paths did not run`). 7 of the 9 expected cases are covered (table below). No path has two lanes, and none has a critical fix re-verified and then cleared. |
| C3 | 3 | Every numbered step has its states: Collect; Prepare; Lanes; Gate (Review, Judge, ApplyFixes, AfterFix, at most 3 passes); Release (gate, FirstPublish, Publish, CommentTrust); HandOff. The rubric rules are in `Gate/prompts/Judge.md` and `Review.md`, the branch rules in `FixIssue.md` and `Lane/AskBranch`. Four departures and one out-of-scope line are declared with reasons (`MAPPING.md:313-326`). Nothing is invented. |
| C4 | 3 | One `Lane` child per repository, all at once (`Followup/Lanes`, `forEach: vars.lanes`); one `Gate` child per pull request, started by both Lane and Release; releases one by one, lower layers first. The person is an `asks` form (`Lane/AskBranch`). Results come back through shared files and child ends. Tiers and hierarchy: below. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable. Faults: 5 event descriptions join two facts; `Lane/WorkIssue` has a criterion nothing proves (`RESULT.md`, "Acceptance criteria nothing proves"); the `drafted` check of `Followup/DraftHandoff` lets a handoff contradict the end (finding 4). |
| C6 | 3 | No trigger code: CEL tables only. Spawn keys are fixed per item and visit (`"lane-" + slug + "-v" + visit`). Gate passes are bounded at 3 and answer rounds at 3; the lane loops over a finite list. One wrong record after a late stop (finding 7). |
| C7 | 3 | `a` against `b`: the same ends, routes, visits and children on all 70 paths, and 790 recorded files identical once run ids and times are masked. |
| C8 | 2 | `LOG.md`: 4 `Compile` (validate attempts), 3 `Check`, 14 agent calls, 1 question round, 1256 s machine time, $8.84. Three or fewer attempts would score 3. The layer finding was still open when the driver stopped with `formalized`. |
| C9 | fail | `check.sh c claude real-resolved`: ended `waitingOnHuman` after 1432 s, expected `resolved`. 33 agent calls in 15 of the 24 agent states. Two lanes ran at once and all three pull requests passed the gate and were merged: core#42 and web#12 after fixes the gate asked for. Both version pull requests were then held (`Judge -humanAsked->` in `root.3.1` and `root.4.1`), because the fake issues do not state the unit of `expiresAt`. The written files fit their outcomes: `report.md` leads with the blocked items, and holds the table, the fixed findings and the set-aside issue. The end follows from the fakes and a careful judge, not from a routing fault. Not run by a real agent: MergeVersion, AwaitPublish, ConfirmVersions, CommentFirstPublish, CommentTrust, CommentRest, PostWaiting, CommitNote, LinkNote. |

## Expected cases (C2)

| Expected | Covered by | |
| --- | --- | --- |
| Merged, then released | `lane-merge-issue-merged-twice`, `release-first-publish-all-known` | yes, though never both in one path |
| Issues waiting on the human, a normal end | `lanes-lane-waiting` and others | yes |
| Nothing to do | `nothing-to-do`, `collect-none-found` | yes |
| Failures routed | `stopped`, the `*-stopped-*` paths | yes; a lost child (`LanesChildFailed`, `RunGateChildFailed`, `ReleaseOneChildFailed`) is untested |
| Two lanes at once | none: `severalCollected` and `repositoryLeft` are sent by no path. The C9 run did take this route, and it worked | **no** (scripted) |
| Two issues in sequence | `lane-merge-issue-merged-twice` | yes |
| Critical finding fixed and re-verified | `gate-judge-critical-fix-asked-twice-elsewhere` re-verifies, then ends `notFixable` | **partly**: never cleared |
| Three-pass limit | `gate-judge-passes-spent-elsewhere` (Review 3, `passesSpent`) | yes |
| Brand-new package | `release-first-publish-brand-new-elsewhere` | yes |

## Agent states (C4)

| Tier / effort | States | Fit |
| --- | --- | --- |
| big / high | Followup: Collect. Lane: FixIssue. Gate: Review, Judge, ApplyFixes | fits: ordering with dependencies, code, adversarial review |
| normal / medium | Followup: WriteLaneBrief, DraftHandoff, JudgeNote, CommitNote. Lane: Prepare, MergeIssue. Release: FindVersionPr, MergeVersion | fits |
| small / low | Followup: Checkpoint, LinkNote, MarkTicket. Lane: Claim, PostWaiting, CommentRest. Release: CommentFirstPublish, AwaitPublish, ConfirmVersions, CommentTrust, CommentWaiting | fits: post or check with clear rules |

All 24 agent states have both, and none names a vendor's model.

The composites are real phases with a purpose, an outcome and outputs: `Releases`, `HandOff`, `Lane/WorkIssue`, `Gate/Passes`, `Release/VersionGate`, `Release/Publish`. Context comes from the ancestors. From `gate-judge-passes-spent-elsewhere`, `agent.ApplyFixes.1.json`:

> ## Where this state sits
> - Part of the process Lane — Work one repository's issues strictly in sequence, each through the gate to its merge or to the human. …
> - Started by its state Lane › WorkIssue › RunGate — Run the gate on the pull request. …
>   - variable `issueRef` = "acme/core#41" — The issue being worked, as owner/repo#n.
>   - variable `issueNote` = "revocation" — The risk to watch on that issue.
> - Process Gate — Run the merge gate on one pull request: a fresh review, the session's judgement and the fixes it asks for. …
> - Inside Gate › Passes — Review, judge and fix the pull request, for at most three passes. …

The gate runs as a child of the lane, not in the parent. `MAPPING.md:313-317` explains it only in passing ("the process starts the reviewer itself"). The reviewer is still fresh, and a separate state judges, so the separation the source wants is kept.

## Path checks

- No `AMBIGUOUS` line; no two paths share both route and visits. Routes, visits and child counts are pinned, so the paths are distinct.
- The content checks are weak. In all 17 `resolved` paths with file checks, `report.md` must contain `| acme/core#41 | waiting on human | #51 | waiting |`: the checks pin a report that contradicts the end. In `resolved` itself both issues were set aside (live claims), yet the report opens "Blocked on you: 1. Follow the steps in the comment on the open pull request."
- 16 crossings between states are checked by no path (`NEEDED` lines).

## What the model could not express, or the library lacks

- Declared departures: one agent call per issue in place of batches; only the releases, not the issue merges, wait for lower layers; repositories are prepared inside their lanes; the rules on ports, processes and scratch clones are in the briefs and checked by nothing.
- All lanes finish before any release starts. So a change that needs a lower-layer version from the same run always waits on the human (the writer says so in `LOG.md`, Answer 1), but it is not in the departures.
- Waiting for CI and for the publish job happens inside an agent's Bash loop, as the source says. The chart has no timer state for it.
- The library cannot express a check that a person's or an agent's shared-container conduct was kept.

## Findings

1. **skill, high.** C9 ended waitingOnHuman where paths/real-resolved.json expects resolved. The fake issues acme/core#42 and acme/web#12 do not say which unit or format `expiresAt` has, so the real judge held both version pull requests (Judge -humanAsked-> in root.3.1 and root.4.1) until the owner confirms it. That is a sound judgement on the fakes given: the fakes make the expected end unreachable for a careful agent, and the release after the gate was never tried by a real agent.
   *Fix:* formalize3/writer/GUIDE.md (Outside systems): a fake issue on the real path states every fact its fix needs (field, unit, format, wanted behaviour), so a careful agent has nothing left to ask. formalize3/compiler/artifacts.ts: let the real path accept any normal end, and pin what the run must have done.

2. **skill, high.** No scripted path has two lanes. The model gives severalCollected a correct two-repository example, but the path made for it was dropped (RESULT.md: 'path collect-several-collected dropped: not realizable by the generated data (NextRelease sends repositoryLeft, not allReleased)'). The route search sends NextRelease straight to allReleased, although two repositories make it send repositoryLeft first. So parallel lanes, the second release and the lost-child routes have no scripted test.
   *Fix:* formalize3/compiler/routes.ts (coveringRoutes) and compiler/compile.ts:375-411: when the replay shows a decision sending another event than the route assumed, rebuild the route from that decision with the event it sent (repositoryLeft, ReleaseOne, NextRelease again) and replay it, in place of dropping the path.

3. **skill, high.** The library fails the skill's own checker: `RULE NO CASE Gate/Passes/ApplyFixes: fixedAgain` makes check.sh print 'LAYERS FAILED … the paths did not run' and exit 1. The rule is sound (gate-judge-passes-spent-elsewhere takes fixedAgain). The generated cases.json gives the Gate process no start parameters, so params.firstHead has no value. Adding _params from the model's parameter examples to a scratch copy gave 'cases: ok (82 table leaves, 29664 cases)'. The driver kept the finding as a note (logs/findings.json) and ended 'formalized', so whoever runs check.sh on the delivered folder sees it fail.
   *Fix:* formalize3/compiler/compile.ts:561-652: write `_params` for every process into cases.json, from the parameters' `example` or `default`.

4. **skill, high.** A handoff may contradict the end. The `drafted` check of Followup/DraftHandoff only looks one way (waitingOpen needs a list); nothing refuses rows that wait when waitingOpen is false. All 17 `resolved` paths with file checks therefore end `resolved` with a report that opens 'Blocked on you' and shows acme/core#41 as waiting on the human, and the generated checks pin that text.
   *Fix:* formalize3/writer/GUIDE.md: a document that reports a state is checked in both directions against the cell holding that state, with an example for each value. formalize3/compiler/simulate.ts: report a stand-in document whose text contradicts the end its path reaches.

5. **skill, medium.** No path has a critical finding fixed, re-verified and then cleared. gate-judge-critical-fix-asked-twice-elsewhere re-verifies and then leaves by ApplyFixes:notFixable; the only other re-verifying path spends all three passes.
   *Fix:* formalize3/compiler/routes.ts:1389-1403: the route that takes a loop and leaves it by the loop step's own event must be kept, and must reach a success end; report it when it is dropped.

6. **skill, medium.** The fakes block normal work, as the real-agent run shows. The fake npm shadows the real one, so `npm test` fails (14 calls matched nothing), although the repositories' scripts are `node --test`. The fake gh has no `issue create` (19 calls failed), so four out-of-scope problems were left for the human to file, which the source gives to the session, and the lane table says 'none' for acme/web#12 although one issue was still to be filed.
   *Fix:* formalize3/compiler/artifacts.ts: pass a fake tool's unmatched local commands (npm test, npm pack) to the real tool. formalize3/writer/GUIDE.md (Outside systems): each effect a brief asks for has a response; the compiler reports a brief that files issues with no `issue create` response.

7. **skill, medium.** A merge can be recorded as not made. When MergeIssue stops after GitHub merged the pull request, Lane/WorkIssue/MergeIssueStopped sets prOpen to true, PostWaiting records 'left open', and AskBranch asks for another branch name. RESULT.md lists this as open after review.
   *Fix:* formalize3/writer/GUIDE.md: after a step with an outside effect stops, a later step reads the system's state before the record says what happened. formalize3/compiler/completeness.ts: report a failure row that sets such a fact to a constant.

8. **skill, medium.** 'All lanes finish before any release' makes a change that needs a lower-layer version from the same run always wait on the human. The writer says so in LOG.md (Answer 1), but it is not among the departures, so the owner does not see it in MAPPING.md or RESULT.md.
   *Fix:* formalize3/processes/Formalize3/prompts/Answer.md: a limit the writer states in its answer goes into `departures`.

9. **skill, low.** Five event descriptions join two facts ('… and said why'): Collect.noneFound, CommitNote.noteRefused, ApplyFixes.notFixable, MergeIssue.mergeHeld, MergeVersion.versionHeld. The checker prints them, but the driver only takes mapping lines that start with 'MAPPING.md', so they reach nobody.
   *Fix:* formalize3/compiler/findings.ts:120: take the lint's lines that start with `processes/` too, and send them to the writer.

There are no `FRICTION:` lines: `LOG.md` is written by the driver.
