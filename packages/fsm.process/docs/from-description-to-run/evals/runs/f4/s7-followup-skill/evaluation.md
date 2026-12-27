# Evaluation: s7-followup-skill, f4 (Formalize3 compiler)

Everything was rerun on fresh copies `a` and `b`, one after the other, with a frozen copy of the skill's scripts. Total: **21 / 24**. C9: **fail**. The process covers the source closely and all its ends work. Two weaknesses stand out: the generated paths reach every branch but miss real data losses, and the generated fakes contradict themselves, which is why the real-agent run did not end as expected.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: Followup, Lane`, exit 0, no warning. `cli build --home <tmp>`: exit 0. `check.sh` prints one lint line, which is not a validator warning; it is scored under C5. |
| C2 | 3 | 51 of 51 scripted paths PASS on both copies, and every expected end and test is covered (table below). |
| C3 | 2 | Every stage, decision, person and parallel group is there, and nothing is invented. One omission: "Re-run only the failed jobs, **and file the flake**" is honoured only in `Fix`. `Revise` and `FixCritical` also wait for CI, but their brief says only "Re-run only failed jobs on a flake" (`model.json:2456`, `:2506`) and they return no `newIssues`, so a flake met there never reaches the hand-off. The gate runs in the lane, not the parent; MAPPING.md's Departures give the reason. The batch split is a reasoned departure. |
| C4 | 2 | Primitives fit: one `Lane` child per repository, spawned together; the person is an `asks`; routing is data; results come back through shared files. Two faults: `Collect` and above all `Prepare` run on `big`/`high` for gathering work (table below). |
| C5 | 2 | Outcomes are checkable and composites are real phases. `Merge.issueMerged` joins two facts (`Lane/process.fsm.json:2137`; `check.sh` reports it). Four states are plumbing with no goal of their own: `JudgeFailed` ("Judge is known to have ended with failed"), `ReviseFailed`, `FixCriticalFailed`, `EndNothingToDo`. |
| C6 | 3 | No hand-written triggers: CEL tables, one event per rule. The spawn key is fixed (`lane-<repo>-v<visit>`). Loops are bounded: 3 reviewer passes, 1 relaunch, 3 calls per agent step, and the issue loop ends with the list. The only TypeScript is the stand-in player. |
| C7 | 3 | 51 of 51 paths have the same end, the same instances and the same final files (instance data and shared data, hashed with run ids and folder names normalised) in `a` and `b`. |
| C8 | 3 | `logs/metrics.json` through LOG.md: 2 `Compile`, 1 `Check`, no dead end. 921 s machine time, 2 agent calls, $2.786, 1 question round (7 answers). |
| C9 | fail | See "Real agent". |

### Expected tests

| Expected | Path |
| --- | --- |
| two lanes at once | `as-given` (`children: {"Lane": 2}`) |
| two issues in sequence in a lane | `as-given` (`root.1/Fix` 2, `root.1/Merge` 2) |
| critical finding fixed and re-verified | `lane-judge-critical-found-twice` |
| three-pass limit | `lane-judge-critical-still-open-elsewhere` (3 reviews, 2 critical fixes, then `Park`) |
| brand-new package | `lane-target-new-package-elsewhere` |
| 404, failed publish, versions not served | `lane-watch-publish-…-elsewhere` (3 paths) |
| nothing to do | `nothing-to-do` |
| one lane waits, the other goes on | `lane-judge-critical-still-open-elsewhere`: acme/app is merged while acme/core waits |

`waiting-on-human` is the path where `Collect` spends its three calls (`Collect:checkFailed`). No path takes `Lanes:childFailed`, or a failure of `Prepare` or `WriteBrief`; `check.sh` lists these as `unproved`, each on a covering route.

## Hierarchy and context

The composites `SetAside`, `Note` and `Gate` are real phases, each with a description, an outcome and declared outputs its leaves write. `Gate` is reused for issue and version pull requests, as the source asks. From `agent.Judge.1.json` of `lane-judge-critical-found-twice`:

> - Part of the process Followup — Resolve a set of follow-up issues across projects: collect them, run one lane per repository, and hand off what is left. […]
> - Started by its state Followup › Lanes — Run one lane per repository, all at once. […]
> - Process Lane — Take one repository's issues in sequence through fix, gate and merge, then release the repository. […]
> - Inside Lane › Gate — Run the merge gate on the pull request handed back: review, judge, have the lane fix, review again after a critical fix. Expected outcome: verdict.md holds the judged findings and the decision on the pull request.

The context comes from ancestors, not from text copied into the prompt.

## Tiers

| State | Tier / effort | Fit |
| --- | --- | --- |
| `Followup/Collect` | big / high | too high: checks with clear rules and an ordering; normal / medium |
| `Followup/Prepare` | big / high | **fault**: attach, clone, list and note; small / low or normal / medium |
| `Followup/CheckpointSetAside`, `Checkpoint`, `LinkNote`, `MarkTicket` | small / low | fits |
| `Followup/WriteBrief`, `WriteNote`, `CommitNote` | normal / medium | fits (`CommitNote` could be lower) |
| `Lane/Fix`, `Review`, `Judge`, `Revise`, `FixCritical` | big / high | fits: code and adversarial review |
| `Lane/Merge`, `Park`, `VersionPr`, `MergeVersion`, `WatchPublish` | normal / medium | fits |

No state lacks a tier or names a vendor's model. The cause is one default: the `session` role is `big`/`high` (`model.json:14-15`), and these two steps do not override it.

## Do the path checks tell anything?

Routes and visit counts separate the paths; `check.sh` gives one `AMBIGUOUS` line (`resolved` also passes on `lane-judge-critical-found-twice`). Data is another matter. I broke one thing at a time in a copy and ran five relevant paths (both critical paths, new package, 404, human decides twice):

| Change | Caught? |
| --- | --- |
| `Judge` keeps neither `records` nor `reviewedSha`, so a re-verification gets no earlier record and no diff base | **no: 5 of 5 PASS** |
| `waitingOn` is removed from `Park`'s inputs, so the drafted steps never reach the step that posts them | **no: 5 of 5 PASS** |
| the new branch the human gives is ignored | **no: 5 of 5 PASS** |

The layers before the paths (validate, routes, cases) pass too. `check.sh` had flagged the first two crossings as `NEEDED … no path checks it`; RESULT.md repeats those 14 lines, then says "Findings: None is open."

The release paths show it plainly. New package, 404, failed publish and versions not served all check the same line, which belongs to another issue: `Waiting on human: acme/core#23: Decide whether parseAmount may throw for callers relying on 0, then comment on the issue.` No path checks "first publish of" or `npm trust github` in the report.

## Real agent

`check.sh c claude real-as-given`: `FAIL real-as-given (expected resolved, got waitingOnHuman)`, after 815 s and 26 agent calls. The path has no check beyond its end.

The process worked: both lanes ran at once, core's two issues went in sequence through fix, review, judge, revise and merge, the version pull request went through the gate, and the hand-off checkpointed and labelled the root ticket. `verdict.md` and `report.md` meet their outcomes. The agents stopped because the fakes disagree with each other:

- `gh pr merge` reports MERGED, but the fake repository's `main` never moves. The gate on acme/core#23: "`main` lacks both"; "their merge commits `c21c21c` and `c22c22c` are not in the clone". It judged a release from that `main` critical and chose `humanDecides`.
- `npm view @acme/core` answers 1.4.0 from the start, before the version pull request that publishes it is merged, and publish run 901 is already green (`model.json:279-322`).

`inspect --history` and the step log: `root.1` `Judge:humanDecides` → `Park` → `waiting`; `root.2` `Merge:lowerLayerMissing` → `Park` → `waiting`; root `Blocked:somethingWaits` → `MarkTicket:labelled` → `waitingOnHuman`. Given those facts, stopping was right.

The app lane also shows a gap. Its `Merge` call stayed open 4 min 39 s waiting for the core lane, then sent `lowerLayerMissing` although, in its words, "acme/app does not depend on @acme/core" and that event "is only the closest available result".

## What the model could not express

- **Departures it states:** no batches of about seven issues (a call per issue keeps context small), and no background launch of reviewers and pollers (each lane has its own gate).
- **Waits:** the waits for CI, the publish job and npm are until-loops inside agent calls, as in the source. The model has no "poll an outside system until" step, so an agent call stays open for the whole wait.
- **A failure's identity:** `failed` and `checkFailed` carry no step name or reason to a later step, so the report cannot say what stopped (finding 4).
- **Order between lanes:** "lower layers merge and release first" exists only as a sentence in the `Merge` and `MergeVersion` prompts. The chart cannot make one child wait for another, so an agent waits inside its call.
- **A failure out of a phase:** `failed` goes to `Relaunch` from `Review` and out of `Gate` from the other steps, so the compiler adds the three `…Failed` states (`formalize3/compiler/model.ts`, `relayFailure`).

## Findings

1. **skill (compiler), high**: the fakes contradict themselves, so the real-agent path cannot end `resolved`. Fix: in `formalize3/compiler/artifacts.ts` (the `FAKE` script, line 1152), keep one state file for all tools, since `npm view` cannot see a flag that `gh pr merge` sets, and let a response run a git merge on the fake origin. Add that field to `formalize3/model.schema.json`. In `formalize3/writer/GUIDE.md:75`, ask that every read-back of a later effect (a version served, a publish run) has a `when`.
2. **skill (compiler), high**: paths do not check the data that crosses states; three mutations pass. Fix: `formalize3/compiler/artifacts.ts`: turn each `NEEDED` crossing into a `vars` or `files` check on a path that reads it, with a distinct value per visit. In `formalize3/compiler/findings.ts`, send `needed` to the writer as an open finding, not a `note`.
3. **skill (compiler), high**: `Park`'s stand-in posts one fixed text whatever it was asked to post (`model.json:1846`, `:1856` are the same example), so four release outcomes look the same. Fix: `formalize3/compiler/artifacts.ts`: when a step passes a text on, play the value it read. Let the model say so with an `echoes` field in `formalize3/model.schema.json`.
4. **skill (writer's guide), medium**: when `Collect`, `Prepare` or `WriteBrief` fails, the run ends `waitingOnHuman` and report.md says only "The run stopped before every lane gave its result: look at its log, then start it again." It names neither the step nor the issues already collected. Fix: `formalize3/writer/GUIDE.md`: a route from `failed` or `checkFailed` to a report must set a cell naming the step and what is known.
5. **skill (writer's guide), medium**: `Prepare` and `Collect` inherit `big`/`high` from the role. Fix: `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`: when a role covers unlike steps, require a tier on each step.
6. **skill (writer's guide), medium**: the flake rule reached one of the steps that wait for CI. Fix: `formalize3/writer/GUIDE.md`: a source's "along the way" rule goes into every step it applies to, with the cell it returns.
7. **skill (compiler), low**: `Fix.md` contradicts itself. The brief says to return "in pr any pull request you opened" with `needsHuman`; the generated line for `pr` says "Only with `handedBack`: leave it out with any other event." `Park` searches for the pull request, which hides it. Fix: `formalize3/compiler/artifacts.ts:78`: do not add "Only with" to a value that another outcome's example or the brief names.
8. **skill (compiler), low**: prompts carry a broken sentence: "GitHub: the repositories, […] the checkouts is reached with the `gh` command". Fix: `formalize3/compiler/artifacts.ts:112`: write "Reach it with the `gh` command: <description>".
9. **skill (compiler), low**: "Waiting on human: acme/core#23: Waiting on human: Do not merge…" in report.md. `Park` returns the steps "as posted", prefix included, and `LaneResult` adds the prefix again. Fix: `formalize3/writer/GUIDE.md`: when code adds a prefix to a cell, the brief says to return the text without it, and a `check` refuses it.
10. **scenario, low**: the expectations do not say how a run that fails before any lane starts should end; `waitingOnHuman` was accepted.

There are no `FRICTION:` lines to quote: LOG.md is the driver's table, not a session's log.

## Three changes that would have raised the score

1. `formalize3/writer/GUIDE.md`, with a check in `formalize3/compiler/completeness.ts`: a tier on each step of a mixed role (C4).
2. `formalize3/writer/GUIDE.md`: carry a cross-cutting rule into every step it applies to (C3).
3. `formalize3/compiler/model.ts` (the renamed exits at line 782): in `relayFailure`, compare only with failures that also leave the phase, so the three `…Failed` states are not needed; and send the "joins two facts" lint back to the writer from `formalize3/compiler/findings.ts` (C5).

Findings 1 to 3 matter more for trust in the result. The rubric does not add them to the total: finding 1 is what turned C9 into a fail.
