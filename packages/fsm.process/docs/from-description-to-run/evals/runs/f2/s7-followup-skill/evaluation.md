# Evaluation: s7-followup-skill, f2 (Formalize3)

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. **Total: 22 / 24. C9: fail.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Followup, Lane` for `cli validate` and `--strict`, no warning; `cli build` succeeds for both. The only complaint is the wording lint in `check.sh`: `RunLanes.lanesDone ... joins two facts ("and closed")`. |
| C2 | 3 | 48 of 48 scripted paths PASS on both copies. All ends and expected tests are covered (table below). `RunLanes:childFailed` is routed but no path takes it. |
| C3 | 3 | Steps 1 to 6 and the "Along the way" rules are in the charts or the briefs. Four departures and five assumptions are declared with reasons in `MAPPING.md`. Weak spot: "so lower layers merge and release first" is only the order of the list, since all lanes run at once; it is declared, and the source starts all lanes at once itself. |
| C4 | 2 | Spawned lanes, one form to a person, real phases `Plan`, `HandOff` and `Gate`, sensible tiers. Three faults: a missing `newPackages` merges a release that must stay open; a new issue's first `Judge` gets the previous issue's `verdict.md`; the release stage is not a phase. Details below. |
| C5 | 2 | Descriptions are imperatives and most outcomes are checkable. (1) The root outcome, "report.md says, for every issue, ...", is false at the end `nothingToResolve`: that run writes no file, and the reasons stay in the variable `setAside`. (2) `RunLanes`' outcome names `lanes/<repository>.md` (`Followup/process.fsm.json:1027`), a file nobody writes; the lane writes `-table.md`, `-notes.md` and `-waiting.md`. (3) The exports for `-notes.md` and `-waiting.md` carry the table's description (`Lane/process.json:79-87`). |
| C6 | 3 | CEL tables only; the TypeScript is the fixed stand-in player with local imports. Spawn keys are fixed per visit (`lane-<repo>-v<visit>`). Agent calls stop at 3, re-verification at 2 after the first review, and the issue loop ends at `size(params.issues)`. |
| C7 | 3 | Same end, route, visits, child count (2 lanes) and final Markdown files for all 48 paths in both copies, after normalising the copy's folder and run ids. |
| C8 | 3 | 2 `Compile` (validate attempts), 1 `Check`, no dead end. 515 s machine time without the expert, $1.97, 2 agent calls, 1 question round with 6 answers. |
| C9 | fail | `real-as-given` cannot end `resolved` as expected. The `acme/cli` lane ended `waitingOnHuman` after 3 refused `Fix` calls, and `RunLanes` needs every lane resolved. I stopped the run after about 9 minutes, with the `acme/core` lane still in its second `Fix` call, so the run has no end of its own. Two causes, both in the fakes: `setup.sh` makes only `workspace/core` a git repository, not `workspace/cli`; and `gh pr view 21` always reports head `4f2a9c1d7b`, while the agent pushed `1aca2d2`, so it can never see green CI on its commit. The agents behaved well: `Fix` wrote "I won't report `success` unless CI has actually passed on `1aca2d2`", the lane brief named the missing clone as a blocker, and the lane's waiting note gives exact steps. `Gate`, the release and `HandOff` were not reached with real agents. By reading only: had the core lane also given up, `AskBranch` would have opened a form, and the path has no answer for it. |

## Expectations

| Expectation | Result |
| --- | --- |
| Collect: start input, three checks, set-aside with reason, ordered lanes | met; the rule checks one lane per repository and no duplicate reference |
| Parallel lanes, issues in sequence | met; both lanes of `resolved` started 1 ms apart, and `acme/core` works #12 then #15 |
| Batches | met; numbered at `maxBatch` 7, declared as a departure |
| Gate per pull request, at most three passes | met; it runs in the lane, not the parent, and the reason given in Departures is only indirect |
| Waiting on human is per issue, other lanes go on | met; it also asks for another branch name |
| Release: gate, publish, `npm view`, new package, 404 | met, apart from the `newPackages` fault |
| Hand off: table, findings, filed issues, waiting list, label | met |
| Failures routed | met; no path for a failing child |
| Test: two lanes at once, two issues in one lane | `resolved` |
| Test: critical finding fixed and re-verified | `lane-judge-critical-found-twice` |
| Test: three-pass limit | `lane-judge-critical-still-open-elsewhere` |
| Test: brand-new package | `lane-merge-path-new-package-elsewhere` |

## C4 in detail

**A missing value merges the release.** `OpenVersion`'s outcome `versionHandedBack` requires `pr`, `headSha` and `ciConclusion`, but not `newPackages`. `MergePath` tests `has(vars.newPackages) && size(vars.newPackages) > 0` (`Lane/process.fsm.json:2241`) and otherwise goes to `MergeVersion`. I removed `newPackages` from the stand-in rows and reran: `FAIL lane-merge-path-new-package-elsewhere (expected waitingOnHuman, got resolved)`. The source says to leave that pull request open.

**Stale verdict.** `verdict.md` belongs to the lane and is never cleared. In `lane-judge-human-needed-twice-elsewhere`, the job `agent.Judge.2.json` (first pass on the second issue, `reverifications` = 0) shows `verdict.md (optional; present)`. `BriefReviewer` is told to ignore it at 0; `Judge` is not told.

**Hierarchy.** `Plan`, `Gate` and `HandOff` each have one purpose, an outcome and declared outputs. `Lane` keeps the source's stage 5 (`OpenVersion`, `MergeVersion`, `ConfirmVersions`, `HoldRelease`) flat beside the issue steps. The compiler reports a missing phase only when a process has none (`completeness.ts:239`).

**Context.** It comes from the ancestors. From `agent.Judge.1.json`, "Where this state sits":

> - Started by its state Followup › RunLanes — Run one lane per repository, all at the same time.
> - Process Lane — Take one repository's issues, strictly in sequence, through fix, gate and merge, then release the repository.
> - Inside Lane › Gate — Run the merge gate on the pull request in hand: a fresh reviewer, the session's judgement, and a re-verification after each critical fix. [...]
>   - variable `issue` = {"ref":"acme/core#12", ... "notes":"Risk to watch: a check that fails open."}
>   - variable `reverifications` = 0

**Waits.** CI and the publish job are waited for inside the agents, by background loops, as the source prescribes, not by timers.

**Tiers.** No state names a vendor's model, and none lacks a tier or effort.

| Tier, effort | States | Fit |
| --- | --- | --- |
| big, high | `Fix`, `Review`, `Judge`, `FixCritical` | right |
| normal, medium | `Collect`, `Prepare`, `BriefLanes`, `WriteNote`, `BriefReviewer`, `ApplyVerdict`, `MarkWaiting`, `MergeVersion`, `HoldRelease` | right |
| small, low | `Checkpoint`, `ShareNote`, `MarkTicket`, `MarkRest`, `Claim`, `MergeIssue`, `ConfirmVersions` | right |
| small, low | `OpenVersion` | low: it also tells flakes from failures and finds the brand-new packages |

## Path checks

There are no `AMBIGUOUS` lines, and the paths pin routes, visits and file contents. They do not pin what is handed to agents. I changed three things together in one copy, layers off, and **all 48 paths still passed**:

- `releaseBlock` for a new package set to `publishFailed` instead of `firstPublish`;
- every lane given `"wrong-branch"` instead of `sessionBranch`;
- the branch name the human gives replaced by a constant.

A fourth change, giving every lane the first repository's checkout, was caught. `check.sh` hints at this itself with its `NEEDED` lines ("35 crossings, 19 covered, 16 no path checks"). The generated `acme/cli#7` rows also show pull request `acme/core#21`: `Fix` never checks that the pull request is in the lane's own repository. `real-as-given` checks only its end.

## What the model could not express

Declared departures:

1. Holding a higher layer's merges and releases until the lower layers are out: no order between parallel children.
2. One agent per batch. Not needed, since each step is a fresh agent.
3. Reviewers and lanes as background subagents. The engine runs them as steps.
4. Asking the same reviewer to reproduce a fix. It waits for the next pass, and on a merge decision there is no next pass, so the request is lost.

Not declared:

- A cell that is valid for one item of a loop: `verdict.md` outlives its issue.
- A report to the human when every issue is set aside.

## Top three compiler, schema or guide changes

1. **`formalize3/compiler/completeness.ts`**: report a decision that reads an optional value a preceding outcome does not require, when absence takes the branch with the outside effect. Here `versionHandedBack` must require `newPackages` (an empty list is allowed). Would raise C4.
2. **`formalize3/model.schema.json`** (with `compiler/chart.ts`): let a loop name the cells that are cleared for each new item, files included. Today only variables can be reset, through `set`. Would raise C4.
3. **`formalize3/compiler/completeness.ts`**: check a process outcome that names a file against every end, and every file named in an outcome against the files somebody writes. Would raise C5.

For C9, the fix is in **`formalize3/writer/GUIDE.md`** and **`model.schema.json`**: `git` takes one folder per fake, and a canned head SHA can never match a commit an agent really pushes.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill (Formalize3) | high | A missing `newPackages` merges the version pull request of a brand-new package. | `compiler/completeness.ts`, change 1 |
| skill (Formalize3) | high | The fakes cannot support the real-agent path: `acme/cli` is not a git repository, and `gh` always reports head `4f2a9c1d7b`. | `model.schema.json` and `compiler/artifacts.ts`: several git folders per fake, and responses that read the pushed branch's head; `writer/GUIDE.md`: say so |
| skill (Formalize3) | medium | The previous issue's `verdict.md` reaches the next issue's `Judge`. | `model.schema.json`, `compiler/chart.ts`, change 2 |
| skill (Formalize3) | medium | The root outcome is false at `nothingToResolve`, and `RunLanes` names a file nobody writes. | `compiler/completeness.ts`, change 3 |
| skill (Formalize3) | medium | No path checks spawn parameters, a form's answer in use, or `releaseBlock`; three such faults pass 48 of 48. | `compiler/simulate.ts`: add the children's parameters and variables to the generated checks |
| skill (Formalize3) | low | The release stage of `Lane` is not a phase. | `compiler/completeness.ts:239`: also report a stage of the source whose steps share cells and have no phase |

There are no `FRICTION:` lines: this folder's `LOG.md` is written by the driver.
