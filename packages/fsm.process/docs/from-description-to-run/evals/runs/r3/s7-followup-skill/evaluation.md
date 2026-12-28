# Evaluation: s7-followup-skill, r3 (Formalize3)

Total **19 / 24**, C9 **fail**. The charts are right and complete; the generated tests and the checker's verdict on them are not.

All runs used a frozen copy of the scripts and fresh copies of the work folder. The generated paths ran with `CHECK_LAYERS=0`, because the plain `check.sh` stops before them (see C2).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `logs/validate-strict.txt`: `valid: FollowUp, Gate, Lane, Release`, no warnings. |
| C2 | 1 | 24 of 24 generated paths pass, but about half of the expected ones exist (table below). The plain `check.sh` ends `LAYERS FAILED: ... the paths did not run`. |
| C3 | 3 | Every stage, decision, person and parallel group of the six steps is in the charts, and MAPPING.md matches them. Batches are left out with the accepted reason; running the gate inside the lane is explained under Out of scope. |
| C4 | 3 | Lanes and releases are spawned per item and joined; AskBranch is a form; results come back through shared files; composites are real phases. Waits are agent until-loops, as the source prescribes. Tiers below. |
| C5 | 2 | Imperative descriptions and checkable outcomes throughout. 11 event descriptions say `passed the check` instead of a fact, and Collection's outcome (every workable issue in one lane, the others set aside) is not ensured after Claim. |
| C6 | 2 | No hand-written triggers: CEL tables, fixed spawn keys with the visit, agent rounds bounded at 3, passes bounded at 3. Three rules are too weak: DraftCheckpoint, ApplyFixes, Claim (findings 4 to 6). |
| C7 | 3 | Copies a and b: the 24 traces are identical in ends, children, files, forms, variables, visits and steps (run ids and folder names normalised). |
| C8 | 2 | From LOG.md: 4 Compiles, 3 Checks, 2624 s of machine time without the expert's wait, $4.70. No dead end that stopped the run; one Fix round went to three stalled paths. The writer also ran its own check 45 times (`logs/tries`). |
| C9 | fail | See below. |

## Expected paths (C2)

| Expected | Generated path | My probe |
| --- | --- | --- |
| All merged and released | yes, `release-first-publish-all-known` (one lane) | `p1-two-lanes` passes |
| Some issues waiting on human | yes, `waiting-on-human` (only the version pull request waits) | `p4`, `p7`, `p8` pass with a lane's issue waiting |
| Nothing to do | yes, `nothing-to-do`, `claim-nothing-to-do` | |
| An agent failing | yes, e.g. `prepare-failed-waiting-on-human` | |
| A child failing | **no** | not probed |
| Two lanes at once | **no** | `p1-two-lanes`: Lane 2, Release 2, Gate 5, and `layerLeft` taken |
| Two issues in sequence in a lane | yes, #41 then #42 | |
| Critical finding fixed and re-verified | **no** | `p3-reverify`: 2 reviews, 1 fix, then cleared |
| Three-pass limit | **no** | `p4-three-passes`: 3 reviews, 2 fixes, `criticalStillOpen`; the other lane still merges |
| Brand-new package | **no** | `p5-brand-new`: `brandNew`, CommentWaiting, no merge |

Other probes: `p2-fix` (merge after a fix), `p6-404` (no trusted publisher), `p7-branch-named` and `p8-branch-declined` (another branch name given or refused). The probes added stand-in rows and paths in a copy; no chart was changed. 8 of 8 passed.

**The path checks.** Each generated path pins its route, visits, children, files and variables, and `check.sh` printed no `AMBIGUOUS` line for them. Some file checks pin wrong content, though: the `resolved` path expects `| acme/core#41 | #51 | waiting |` in report.md (`paths/release-first-publish-all-known.json:115`).

## Hierarchy and context (C4)

Collection, HandOff, IssueWork, Passes and Publishing each have one purpose, an outcome and outputs their leaves write (IssueWork: `laneWaiting`, `leftBehind`; Passes: `verdict.md`, `head`). FollowUp, Lane, Gate and Release pass context down through parameters.

"Where this state sits" for `ResolveIssue`, from path `waiting-on-human`, instance `root.1`:

> - Part of the process FollowUp — Resolve a set of follow-up issues across projects: claim, fix, gate, merge, release, hand off. Expected outcome: Every workable issue is merged and closed, or waiting on human with the exact steps in report.md.
> - Started by its state FollowUp › RunLanes — Run one background lane per repository, all at once. [...]
> - Process Lane — Work one repository's issues strictly in sequence, each to a merged pull request or to waiting on human. [...]
> - Inside Lane › IssueWork — Fix one issue, take its pull request through the gate and merge it. Expected outcome: The issue is merged and closed, or humanSteps or the gate's result holds what the human must do.

The section also lists the values of `lanes` and `checkouts`. The agent gets its context from its ancestors.

| Tier / effort | Agent states |
| --- | --- |
| big / high | FollowUp: Collect. Lane: ResolveIssue. Gate: Review, Judge, ApplyFixes |
| normal / medium | FollowUp: Prepare, WriteLaneBrief, DraftCheckpoint, WriteNote. Gate: BriefReviewer. Release: FindVersionPr, WaitPublish |
| small / medium | Lane: MergeIssue. Release: MergeVersion |
| small / low | FollowUp: Claim, PostCheckpoint, LinkNote, MarkTicket. Lane: MarkIssue, MarkRest. Gate: MarkWaiting. Release: ConfirmVersions, CommentWaiting |

All 23 have both settings and none names a model. Collect and Judge could be `normal`: they order by given rules and judge by a rubric. That is a cost point, not a fault.

## C9

**Fail.** `check.sh real claude real-release-first-publish-all-known` printed `FAIL ... (expected resolved, got waitingOnHuman)`: 32 agent calls, about 12 minutes, $4.60, no agent error. Both lanes ran at once.

- **What worked:** acme/core #41 and #42 were fixed test-first, gated and merged. Version pull request #60 went through the gate, was published, and npm showed `@acme/core@1.3.0`. The checkpoint, label and report were made, and the report names the one waiting item with exact steps, as its outcome asks.
- **Why it ended elsewhere:** `inspect --history` shows `RunLanes -lanesLeft->`. In lane acme/app the gate cleared pull request #31, then MergeIssue returned `notMerged`. The judge had written `Landing order still applies ... hold the merge of #31 until both have landed`, from docs/process/README.md. The owner had answered the opposite, and no prompt says so. The chart cannot wait there either, since releases start after every lane is back.
- **Smaller loss:** results.md shows #12 as `not merged` without its pull request, because PublishMerged runs only after a merge. The number survives only in the agent's steps.
- **Fake limit:** the fake `gh` gave two different filed issues the same number, #70. The checkpoint noticed and said so.
- **Not run by a real agent:** ApplyFixes, CommentWaiting, LinkNote, MarkRest, MarkWaiting.



## What the model could not express

- **Batches of about seven issues:** each issue is its own agent call here, so they are not needed.
- **A separate request to the reviewer to reproduce a fix:** folded into the first request and counted among the passes.
- **A looser definition of a pass in merging.md:** the bound is fixed at build time.
- **An issue waiting for a lower layer's release:** reported as waiting, not resumed in the same run, because releases start only when every lane is back. This is the one real loss of function.
- **Lanes hand back their own version pull request:** moved to the release stage, so releases go layer by layer.

I found nothing the source asks for that the library itself lacks. The three `path ... did not end` departures are stale.

## Top three changes to Formalize3

1. **Generate the child-branch paths:** `formalize3/compiler/children.ts` and `artifacts.ts`. Would raise C2.
2. **Write every outcome example as a case, for all processes:** `formalize3/compiler/compile.ts`, before line 578. It should remove the false `LAYERS FAILED`, so `check.sh` runs the paths.
3. **Ask for checks against the input, not the agent's own text, and against the last round, not the start:** `formalize3/writer/GUIDE.md`. Would raise C6.

## Findings

There are no `FRICTION:` lines, since no session followed the skill.

1. **skill, high.** Coverage: the 24 generated paths never run two lanes at once, take a fix or a re-verification, reach the three-pass limit, find a brand-new package, or leave a lane's own issue to the human. Every generated path that reaches RunLanes has one lane. logs/data.txt says so as COVER notes, which are not sent back to the writer, and the driver still ends `formalized`. The branches work: eight hand-written probe paths all passed.
   Fix: formalize3/compiler/children.ts and artifacts.ts (path plans for child targets, artifacts.ts:779): find why the search gives up on child branches it reaches (its own trace shows Lane reaching MergeIssue:notMerged and ending leftWaiting; I did not trace the cause further), and keep the model's full two-lane example in at least one path so two children run at once. compile.ts: turn COVER notes on model-named outcomes into findings, not notes.
2. **skill, high.** check.sh fails on this library: 4 `RULE NO CASE` findings (Gate/Judge fixDecided, reverifyDecided, criticalStillOpen; Release/WaitPublish noTrustedPublisher), then `LAYERS FAILED ... the paths did not run`. They are false: with an answer shaped like the model's own example each rule fires. The model holds those examples, but compile.ts:559 adds outcome cases only for steps of the root process that a kept path plays, so the examples of child processes never reach processes/cases.json.
   Fix: formalize3/compiler/compile.ts (the cases block before line 578): write every agent outcome's `example` (outputs and files, all processes) as a case, with the loop counter at 0 and at its bound. Then the driver should not report `formalized` while check.sh fails.
3. **skill, high.** An owner's answer is in the chart but not in the prompts. The owner answered that issues merge as they pass the gate and only releases go layer by layer (model.json, answer mergeOrder). The prompts of Gate/Judge and Lane/MergeIssue do not say so. In the C9 run the judge read `Landing order: lower layers merge and release first` in docs/process/README.md and added to a `merge` verdict: `hold the merge of #31 until both have landed`. MergeIssue then returned notMerged. Releases start only after every lane is back, so acme/app#12 went to the human.
   Fix: formalize3/writer/GUIDE.md (answers): put an answer that settles a conflict in the source into the brief of every agent that reads the conflicting document; `applied` should name those briefs. compile.ts could flag an answer whose `applied` names an agent state while its brief is unchanged.
4. **skill, high.** DraftCheckpoint accepts a checkpoint that tells the human the wrong thing. In path waiting-on-human results.md says `Approve the new permission, then merge the pull request`, while report.md leads with `first publish of @acme/core`, and the path passes. The rule compares `waiting` with checkpoint.md, which the same agent writes; against results.md it only tests `none`. The same default row makes the resolved path's report say `| acme/core#41 | #51 | waiting |`, and the path pins that text.
   Fix: formalize3/writer/GUIDE.md (agent checks): a summary's check must compare each source item with the summary (here: every `Waiting on human:` line of results.md appears in checkpoint.md). compile.ts/completeness.ts: flag a check that tests an agent's output only against a file the same agent wrote.
5. **skill, medium.** Gate/ApplyFixes accepts a second fix round with no new commit: the rule is `outputs.head != params.headSha` (processes/Gate/process.fsm.json:886), the head first handed back, not the head just reviewed. In the three-pass probe ApplyFixes returned the same SHA twice and both were accepted.
   Fix: model.json (compare with vars.reviewedHead or the previous vars.head); formalize3/writer/GUIDE.md: in a loop, a `changed` check compares with the value of the last round, not the start parameter.
6. **skill, medium.** Claim can drop an issue silently: its rule checks that every issue left in lanes is claimed, not that every collected issue is in claims or setAside. In the single-lane paths claims holds acme/app#12 while lanes has no acme/app, and nothing objects.
   Fix: model.json / formalize3/writer/GUIDE.md: when an agent rewrites a list, check that each earlier item is kept or listed with a reason.
7. **engine, medium.** RESULT.md and MAPPING.md carry three stale departures: draft-checkpoint-stopped-find-version-pr-waiting-on-human, mark-ticket-labelled and mark-ticket-wayfinder-commented `did not end` and have `not been seen to pass`. All three pass in RESULT.md's own list and in both of my reruns. The writer spent a Fix round (77 s, $0.52) on what it judged a runner stall.
   Fix: formalize3/formalize.ts: rerun a NOT ENDED path alone once before making it a finding; compile.ts report(): drop a path departure when that path passes in the last check.
8. **skill, low.** Eleven event descriptions (FollowUp 5, Lane 2, Gate 3, Release 1) say an answer `passed the check` instead of naming the fact (`The session's ordered lanes passed the check`).
   Fix: formalize3/writer/GUIDE.md: an outcome's description names what is true in the world, never the check.
