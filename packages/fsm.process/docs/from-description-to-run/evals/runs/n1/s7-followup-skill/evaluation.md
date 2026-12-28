# Evaluation: s7-followup-skill, n1 (Formalize3)

**Total 20 / 24. C9: fail.** Compiler output of `model.json`, judged from fresh copies with a frozen copy of the skill's scripts. The process is sound and nearly complete. What costs it is around it: a fake `gh` that cannot follow a real agent, no test of the source's one question to the human, indirect "waiting" lines, and tiers left to the role's default.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 valid and built | 3 | `valid: FollowUp, Gate, Lane, Layers, Release`, no warning, on both copies; `build: ok`, same hashes. Also valid with `--strict` (`logs/validate-strict.txt`). |
| C2 every path runs | 3 | Copy a: 78 of 78 PASS. Copy b: 67 of 78 on the first pass, 11 `NOT ENDED ... waits on nothing`; the same 11, rerun by name, all PASS (see C7). Every expected end and loop has a path (below). |
| C3 fidelity | 2 | Every step of the source is there. One omission: the human's list lacks the exact steps (below). Smaller gaps: 12 of the "departures" are notes about timeouts, and unfiled findings can be lost. |
| C4 right primitives | 2 | Primitives and hierarchy are right. Effort `high` is a role default on routine work, and the same merge has two tiers. |
| C5 goals and events | 2 | Descriptions are imperatives and most outcomes checkable. `nothingToDo` is "The decision read what the step before found." (`FollowUp/process.fsm.json:3626`), which names no fact. `HandOff`'s outcome "the root ticket carries the checkpoint" is false on `noRootTicket` and `CheckpointStopped`. The 27 `*Stopped` and `*ChildFailed` states repeat their outcome as their goal. |
| C6 code | 3 | All triggers are generated CEL tables, one event at a time; `cases: ok (85 table leaves, 29636 cases)`. Spawn keys are fixed per item and visit. Loops with no person are bounded: passes 2 re-asks, glances 1, guided 1, reruns 1, each agent 3 calls. |
| C7 reproducible | 3 | After the rerun of those 11, all 78 traces are the same in both copies: end, steps, visits, child counts, files and variables (0 of 78 differ). The first-pass misses came from the checker under load, not from the library. |
| C8 effort | 2 | From `LOG.md`: 4 Compile, 3 Check, 1798 s machine time, $4.65, 5 agent calls, 2 question rounds. Both Fix rounds went on false `NOT ENDED` findings and only added departures. The driver ended `unverified`. |
| C9 real agent | fail | `real-label-marked` never ended: it waits on a form the path does not answer (below). |

## C2: the expected paths

| Expected | Path |
| --- | --- |
| all merged and released | `release-find-found` and 5 more `allResolved` paths |
| waiting on human, a normal end | `waiting-on-human`, `lanes-some-waiting` |
| nothing to do | `nothing-to-do`, `collect-none-to-work-sets` |
| two lanes at once, a lane with two issues in sequence | `waiting-on-human` (`root.1` works two issues, `root.2` beside it) |
| critical finding fixed and re-verified | `gate-judge-critical-asked-twice-waiting-on-human` (Review 3, Fix 2, then merged) |
| three-pass limit | `gate-judge-critical-still-open-elsewhere` |
| brand-new package | `release-new-packages-brand-new-waiting-on-human` |
| 404 of an existing package | `release-watch-no-trust-waiting-on-human` |

**Not covered by any path:** `AskBranch` (the only question the source puts to the human), `TakeNext:branchBlocked` and `noBranchLeft`, the failed-lane branch (`AnyFailed:someFailed`, `HoldFailed`), every `childFailed`, `AnyWaiting:none`. `RESULT.md` says so (`COVER` lines). The examples make lib#12 build on lib#11, so a held first issue always ends in `baseWaiting` before the branch is looked at.

I wrote three probe paths on a scratch copy with that dependency removed. All pass: a new branch name resumes the lane, declining marks the rest `Branch name needed`, and naming the blocked branch asks again. The route works; it is only untested. The failed-lane route I did not run.

**The checks themselves.** No `AMBIGUOUS` line. The paths pin routes, visits, children, files and variables, so they are not vacuous. The exception is the real-agent path: `real-label-marked.json` holds only `expect: waitingOnHuman`, which almost any degraded run would reach.

## C3: what is missing

- **Exact steps.** The source ends an issue "waiting on human with the exact steps the human must take". When the gate holds a pull request, `report.md` and `waiting.md` say "The gate held pull request 31: follow the Waiting on human steps in its verdict, then merge it." (`model.json:3891`). The steps are far down the report, or only in the issue comment. The list is also not numbered.
- **Unfiled findings.** `Judge.clean` requires `filedNow` when a finding's action is `file`; `fixAsked`, `criticalAsked` and `humanNeeded` do not (`model.json`, `Judge`). In the C9 run both judges returned `fixAsked` with `file` findings and `filedNow: []`, and the run accepted it.
- **A release that does not exist.** When the lower repository ends `nothingToRelease`, the issue waiting for it is told to "finish that release as its own steps say", and there are none. The base path `waiting-on-human` shows exactly this.
- Correct and reasoned: lanes not split into batches; the gate as a child of the lane and of the release; lower layers released first; the owner's documents read, not invented. The four-hour limit on the branch question is an addition, listed as a departure.
- `MAPPING.md` "Departures" carries 12 rows "No change for the path that stopped at ...", which are not departures from the source.

## C4: hierarchy, tiers and context

Hierarchy: `Prepare`, `HandOff` (with `Leftovers`), `Lane/Resolve`, `Gate/Passes` and `Release/Publish` are real phases with a description, an outcome and declared outputs. Results flow up through shared files.

| Agent state | tier / effort | Judgement |
| --- | --- | --- |
| Lane/Work, Gate/Fix, Gate/Review | big / high | fits |
| FollowUp/Collect, Gate/Judge, Lane/Guide, FollowUp/HoldFailed | normal / high | medium is the norm for judging; defensible here |
| FollowUp/Attach, FollowUp/Note | normal / high | should be medium |
| FollowUp/Checkpoint, Lane/MarkWaiting, Release/AskHuman | normal / high | posting a comment from given text: small or normal, low or medium |
| Release/Merge | normal / high | fault: `Lane/Land` does the same merge on small / low |
| Release/Watch | normal / high | fault: polling a job and reading a 404 |
| Gate/Glance | small / low | weak: it is the last check before a merge without a re-review; normal / medium |
| FollowUp/Claim, Label, RecordAside, Lane/Land, Release/Find, Rerun, Confirm | small / low | fits |

No state names a vendor's model. "normal / high" is the default of the role `session` (`model.json`, `roles`), inherited by every step that sets nothing.

Context reaches the agents from the chart. "Where this state sits" of `agent.Fix.1.json` (`gate-judge-critical-asked-twice-waiting-on-human`, `root.1.1`):

> - Part of the process Lane — Work one repository's issues strictly in sequence, each to a merged pull request or to waiting on human. Expected outcome: lanes/<repository>-<round>.md in the shared data holds each issue's state, pull request and gate verdict.
> - Started by its state Lane › Resolve › GatePr — Run the gate on the pull request. Expected outcome: The gate's verdict is in the shared data, passed or held.
>   - variable `branch` = "claude/followup" — The branch the lane works on. [...]
>   - variable `issueNote` = "risk: revocation" — Its note: the risk to watch, or first publish needed. [...]
> - Process Gate — Run the merge gate on one pull request: a fresh review, the verdict, its fixes and at most three passes. [...]
> - Inside Gate › Passes — Review the change, judge the findings, have them fixed and re-verify a critical fix. Expected outcome: The findings are judged and each one to fix is fixed, or holdWhy says what holds the pull request.

The long rules on ports, pollers and flakes are repeated in five briefs as hand-written text.

## C9: why it failed

`check.sh <copy> claude real-label-marked`, about 11 minutes. I stopped it once it could no longer end by itself (nothing answers the form, whose deadline is four hours). `inspect`: `root.1: Lane/AskBranch (running, Lane)`, `open: root.1/AskBranch/askBranch`.

1. The source says "the session branch". No parameter names it, so `Attach` chose its own session's branch. The fake answers `headRefName: claude/followup` and looks up that branch's head, so `headRefOid` was empty.
2. The agents did good work: the reviewer tried the change over HTTP before and after, and the lanes wrote failing tests first. Both judges then noticed the head could not be confirmed, both `Fix` calls returned `notFixed`, and both gates held.
3. `gh issue create` is not in the fake (0 responses), so out-of-scope findings could not be filed.
4. The fake issue lib#12 does not say it builds on lib#11, which the stand-ins assume. `Collect` rightly returned `buildsOn: []`, so the lane asked for another branch name, and the path has `"answers": []`.

The files the agents wrote (`findings.md`, `verdict.md`, the two issue comments) meet their outcomes. No real agent ran `Land`, `Guide`, `Glance`, or anything in the release and the hand-off.

## Findings

No `FRICTION:` lines exist (no skill session). The driver's own log says `formalize: unverified`.

1. **skill, high** (`formalize3/writer/GUIDE.md`, `compiler/completeness.ts`): the fake must cover every write its briefs ask for, and any name it hard-codes must be a parameter. Add a check for a brief that files an issue with no `issue create` response, and for a branch fixed in the fake but named by no parameter.
2. **skill, high** (`formalize3/compiler/routes.ts`, `writer/GUIDE.md`): a form no generated path reaches should be a finding for the writer, not a note, and the real-agent path should answer the forms it can meet.
3. **engine, high** (`.claude/skills/fsm-process-from-description/scripts/check.sh`, `trace.mjs` `waits`): on a loaded machine a run between two steps is stopped as "waits on nothing". It gave 11 false failures here and 13 non-passing paths in the session's last check. Take the reading twice, some seconds apart, and stop only if the run's history has not moved.
4. **skill, medium** (`formalize3/formalize.ts`): rerun `NOT ENDED ... waits on nothing` paths alone before sending them to the writer. Two Fix rounds and 12 false departures came from this.
5. **skill, medium** (`formalize3/compiler/completeness.ts`, `tier-by-role`): it only fires for a role on `big`. Apply it to effort `high` and to `normal` roles too.
6. **skill, medium** (`formalize3/writer/GUIDE.md`): what waits on a person carries the steps themselves, not a pointer to another file; and a condition on one outcome (`filedNow`) belongs on every outcome that can carry the same data.

## What the model could not express

Listed departures: the branch question cannot wait "until the other lanes finish" (a lane cannot see its siblings), so it has a four-hour limit; lanes are not split into batches; the owner's documents win inside a step, not in the chart. The library lacks nothing else the source asks. Child failures are routed but cannot be tested by a generated path.

## Top three changes to Formalize3

1. `formalize3/compiler/completeness.ts` (and `writer/GUIDE.md`, "Outside systems"): check the fake against the briefs, for missing writes and hard-coded names. This is the C9 failure.
2. `formalize3/compiler/routes.ts`: vary the examples to reach every form, answer forms in the `real-*` path, and give that path checks beyond its end.
3. `formalize3/compiler/completeness.ts`: widen `tier-by-role` to effort and to `normal` roles. This is the C4 point.
