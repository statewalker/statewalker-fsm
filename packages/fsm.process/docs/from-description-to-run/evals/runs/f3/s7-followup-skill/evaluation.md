# Evaluation: s7-followup-skill, f3 (Formalize3)

**Total: 19 / 24. C9: fail.** Everything was rerun with a frozen copy of the skill's scripts: two fresh copies for the 30 generated paths, a third with ten probe paths and their stand-in rows written by the evaluator, and a fourth with real agents.

The chart holds nearly the whole source, and its untested routes mostly work when probed. The loss is in testing: no generated path enters the gate's loop or takes a release past "no version pull request". Three defects sit unseen behind that.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: Followup, Gate, Lane, Release`, no warning. `cli build` succeeds. |
| C2 | 1 | 30 of 30 generated paths pass on both copies (exit 0), but they cover 5 of the 8 expected ends and tests (table below). Missing: a critical finding fixed and re-verified, the three-pass limit, a brand-new package. `check.sh` says so itself: `Gate: 17 of 20 pair(s) no path's trace takes`, `Release: 38 of 40`. |
| C3 | 3 | Steps 1 to 6 and the "Along the way" rules are in the charts or the briefs. Batches, layer order and the gate's place are declared departures with reasons. The added steps carry an owner's answer, an `(assumed)` or an `(engine)` mark. |
| C4 | 2 | Right primitives and real phases. Faults: `VersionPr` is on `big`/`high` for lookup work, and the gate's last pass does not reach its parent (probe `probe-spent`). Details below. |
| C5 | 2 | Descriptions are imperatives and most outcomes can be checked. (1) The root outcome ends "report.md says which" (`Followup/process.fsm.json:4`), but at the end `nothingToResolve` no file is written: 0 `.md` files in that run. (2) `BriefLanesFailed` has the outcome "BriefLanes is known to have ended with failed." (`:1587`), which cannot be false; its twin is at `:1599`. (3) `lanesDone` joins two facts, "merged and released" (`:1574`, the lint's line). |
| C6 | 2 | CEL tables only; the TypeScript is the fixed stand-in player. Spawn keys are fixed per visit, agent calls stop at 3, re-verification at 2 after the first review. Faults, each reproduced: `mergeReady` accepts an unfixed critical finding (`Gate/process.fsm.json:535`); `passesSpent` has `"set": {}` (`:556`); `HoldUnposted` always sets `blocked` to true (`Lane/process.fsm.json:1327`). |
| C7 | 3 | For all 30 paths the end, the number of instances and the final Markdown files (md5, run ids and folder normalised) are the same on both copies. |
| C8 | 3 | `LOG.md`: 2 `Compile` (validate attempts), 1 `Check`, no dead end. 1863 s of machine time without the expert, $5.38, 2 agent calls, 1 question round with 6 answers. The writer's own `check.mjs` runs are not logged, so they are not counted ("Down to 11 findings" shows there were some). |
| C9 | fail | See below. |

## Expected ends and tests

| Expectation | Result |
| --- | --- |
| End: all merged and released | `resolved` passes, but every scripted run answers `noVersionPr`, so nothing is ever released. In `resolved` each lane merges one issue and sets two aside. Counted as covered, weakly |
| End: some waiting on human | covered, `mark-ticket-revised` and others |
| End: nothing to do | covered, `nothing-to-resolve` |
| Two lanes at once | covered, `"children": {"Lane": 2}` |
| Two issues in sequence in a lane | covered, `lane-merge-issue-merged-twice` |
| Critical finding fixed and re-verified | **no path** (the chart does it: `probe-reverify` passes) |
| Three-pass limit, Waiting on human | **no path** (`probe-spent` passes, with the record defect) |
| Release with a brand-new package | **no path** (`probe-newpkg` passes) |

The other expectations hold: a start input, set-aside with a reason, ordered lanes, the gate per pull request, a blocked lane that leaves the others running, the 404 branch, the hand-off table and label, and routed failures. `RunLanes:childFailed` is routed but no path takes it; `RESULT.md` notes that the path was dropped.

### Quality of the path checks

`check.sh` prints no `AMBIGUOUS` line. The checks pin routes, visits, files and variables. They are thin below the first child: of 60 data crossings it reports 40 that no path checks, including every variable of `Gate`. `lane-hold-issue-issue-waits-twice-elsewhere` reaches "Waiting on human" only because `Work` fails, never because the gate stopped a pull request.

## Probes (evaluator's own paths)

| Probe | Result |
| --- | --- |
| `probe-reverify` | `resolved`; both passes are in the record |
| `probe-spent` | `waitingOnHuman` after 3 reviews. **Defect:** the record handed to the lane holds passes 1 and 2 only. The third judgment, the one that stops the pull request, is lost. The report also lists the open critical finding, twice, under "fixed before merging", for a pull request that was not merged |
| `probe-spent-decline` | `waitingOnHuman`; unstarted issues are listed as needing another branch name, as the owner answered |
| `probe-newpkg`, `probe-404` | `waitingOnHuman`, each with its comment |
| `probe-released`, `probe-fix-merge` | `resolved` |
| `probe-gate-crash` | `waitingOnHuman` |
| `probe-critical-merged` | **Defect:** `Judge` returns `mergeReady` with a finding of severity `critical` and `fix: false`. The check accepts it, the verdict is `merge`, the record row reads "critical, open", and the run ends `resolved` |
| `probe-unposted` | **Defect:** `Work` and then `HoldIssue` fail with no pull request opened. The report says "look at acme/cache#12 and its open pull request", its table says "none", and the lane asks for another branch name |

## C4: hierarchy, context, tiers

- **Composites.** `Collect`, `Start`, `Lane/Issue` and `Release/Ship` are real stages. Each has one purpose, a description and an outcome, and declares outputs that its leaves write.
- **Results flow up** through shared files (`gate/`, `release/`, `results/`, `waiting/`), except the third pass above.
- **Context.** Agents get theirs from ancestors and declared inputs. From the prompt of `Lane/Issue/Work` in `resolved` (`root.1/jobs/agent.Work.1.json`):

> ## Where this state sits
> - Part of the process Followup — Resolve a set of follow-up issues across projects: collect them, run one lane per repository, gate and release, hand off. Expected outcome: Every follow-up issue is merged and closed, waiting on human with the exact steps, or set aside with its reason; report.md says which.
> - Started by its state Followup › Start › RunLanes — Run one background lane per repository, all at once. […]
> - Process Lane — Work one repository's issues strictly in sequence, gate each pull request, then release the repository. […]
> - Inside Lane › Issue — Take one issue from its claim to its merge, or leave it waiting on human. Expected outcome: results has the issue's row: merged, or waiting on human.

It also shows each lane the other lanes' `candidates`, `lanes`, `repositories` and `plan`, which it does not need.

| Agent state | Tier, effort | Fits? |
| --- | --- | --- |
| Followup: `CheckIssues`, `OrderLanes`, `Prepare`, `BriefLanes`, `DraftNote` | normal, medium | yes |
| Followup: `Checkpoint`, `CommitNote`, `MarkTicket` | small, low | yes |
| Lane: `Work` | big, high | yes |
| Lane: `MergeIssue` | small, low | yes |
| Lane: `HoldIssue` | normal, medium | yes |
| Gate: `Review`, `Judge`, `Fix` | big, high | yes |
| Release: `VersionPr` | big, high | **no**: it finds a pull request, waits for CI and runs `npm view`. It takes the `lane` role's default |
| Release: `MergeVersion`, `WatchPublish`, `ConfirmNpm`, `HoldFirstPublish` | small, low | yes |
| Release: `HoldRelease` | normal, medium | yes |

No state lacks a tier and effort, and none names a vendor's model.

## C9: the real-agent run

`check.sh <copy> claude real-resolved` could not end `resolved`. I stopped it after the outcome was settled, so it has no end of its own. From the run's steps:

- **Cache lane:** `Work -stuckOpen-> TakeStuck -> HoldIssue -issueWaits-> … -branchBlocked-> AskBranch`. It then waited on a form for which the path has no answer (`"answers": []`).
- **Server lane:** `Work -setAside-> … -dependencyHeld-> KeepWaiting … Work -setAside-> RunRelease`. `KeepWaiting` adds a Waiting on human line, so this lane alone rules out `resolved`.

The cause is the fakes, not the agents:

- Both checkouts are folders of one git repository (`"git": "workspace"`, `model.json:438`), so the lanes shared a working tree and one `followup-session` branch. The server agent: "The checkout has no .git of its own and no acme/server remote … followup-session is already in use by the acme-cache lane".
- `gh pr view 101` always reports head `a1b2c3d`. The cache agent, which had committed `8219442`: "Its `ci` check is green, but on a1b2c3d, so it is not evidence for the fix".

The agents that finished met their outcomes: `lane-brief.md` holds the brief plus the shared-container rules, the lanes are in the right order, and the waiting comment gives seven exact steps. The reviewer of the version pull request found its empty diff. Not reached with real agents: the end of that gate, the merge, the publish and the hand-off.

The run also showed that a lane's `setAside` can hide a request to the human. The server agent wrote "NEEDED FROM THE HUMAN" in its reason; that text goes to the results table only, never to the Waiting on human list.

## What the model could not express

Declared departures:

1. Lanes run at the same time, so a higher layer may merge or release before a lower one. `VersionPr` softens this by waiting for a dependency's release.
2. A batch is a number on each issue. Each issue has its own agent call, so the reason for batches is gone.
3. The gate and the version merge run in children of the lane, played by the session role, because a parent cannot act on a child's handback while the child runs.

Lacking in the library or the compiler: a parent that serves a running child's handback, ordering between parallel children, and fakes with several repositories whose state follows what agents push.

## Findings

`LOG.md` has no `FRICTION:` lines (it is written by the driver), so none can be quoted. Paths are under `docs/from-description-to-run/`.

1. **skill, high.** Generated paths stop one level down: the targets for loops and outcomes are built only for children the root spawns, so `Gate` and `Release` get none. *Fix:* `formalize3/compiler/artifacts.ts` (the loop over `root.steps` that calls `childTargets`) should go through spawns recursively, with `children.ts` playing the nested target.
2. **skill, high.** The fakes cannot carry a real run. Findings of the same kind were reported in f1 and f2. *Fix:* `formalize3/model.schema.json` (`fake.git` as a list) and `compiler/artifacts.ts` (`fixtures`: one repository and bare origin each; `pr view` reading the pushed head); say so in `writer/GUIDE.md`, "Outside systems".
3. **skill, high.** When a loop's bound is spent, the compiler drops the bounded outcome's `set`, so the last round's data is lost without a finding. *Fix:* `formalize3/compiler/chart.ts` ("bounded loops"): keep the outcome's `set` and let `exhausted.set` override it, or report the cells dropped; describe `exhausted.set` in `writer/GUIDE.md`, which does not mention it.
4. **skill, high.** `mergeReady` lets an unfixed critical finding merge. *Fix:* `writer/GUIDE.md`, "agent": an outcome leading to an outside effect must refuse the case its siblings exist for, with that case as its `counterExample`.
5. **skill, medium.** The report calls findings "fixed before merging" when the pull request was stopped, and `HoldUnposted` claims an open pull request that may not exist. *Fix:* `writer/GUIDE.md`, "write": text built from data states only what its cells prove on every route into it.
6. **skill, low.** `VersionPr` takes `big`/`high` from its role. *Fix:* `writer/GUIDE.md`: set `tier` and `effort` on a step whose work is lighter than its role's.
7. **skill, low.** The root outcome names `report.md`, which the end `nothingToResolve` does not write. *Fix:* `compiler/completeness.ts`: report a file named in a process's outcome that some route to an end does not write.

## Top three changes to Formalize3

1. `compiler/artifacts.ts` (with `children.ts`): path targets for nested children. This would raise C2 and would have run the route behind finding 3.
2. `compiler/chart.ts` (with `writer/GUIDE.md`): keep the last round's data when a loop is spent. This would raise C4 and C6.
3. `model.schema.json` and `compiler/artifacts.ts`: one git repository per fake repository, and answers that follow the pushed head. This removes the cause of the C9 failure.
