# Evaluation: P5, s7-followup-skill

Total **14 / 24**. C9: **fail** (expected `resolved`, got `waitingOnHuman`).

All scripted runs were repeated on two fresh copies with a frozen copy of the skill's scripts. The evaluator also ran eight paths of its own on two more copies, adding only stand-in rows. No file of the session was changed.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` on both copies: `valid: Followup, Gate, Lane, Release`, no warning. The build succeeds. `check.sh`'s own lint adds two wording notes (`repositoryReleased`, `partlyMerged` join two facts). |
| C2 | 1 | 11 of 11 paths pass, but they cover 5 of the 10 expected ends and tests (table below). Half is the threshold for 1. |
| C3 | 2 | Every stage, decision and wait of the source has a state, and the batches, the layer order and the branch name are reasoned departures. The gate moved from the parent into the lane without a reason (`MAPPING.md:39`). A problem found in the third judgement is dropped. |
| C4 | 1 | Lanes are parallel children, reviewers fresh agents, and data decisions are rules. But a failed child counts as an ended one, so its result does not reach the parent, and the checkout path is doubled at the boundary. Gate and Release are flat. |
| C5 | 2 | Descriptions are imperatives and outcomes can be checked. Two events join two facts. The root's outcome "Every named issue is merged and closed, set aside with a reason, or waiting on human" is false after a failed gate. `HandOff` declares no outputs. |
| C6 | 2 | Fixed spawn keys, bounded loops (3 repairs, 2 re-verifications, 3 evidence rounds), rules and writes with no side effects. `criticalStillOpen` (`Gate/process.fsm.json:579`) omits the `toFile` update its sibling rules make, and rules read `outputs.event` unguarded. |
| C7 | 3 | The traces of all 11 paths are identical between the copies once run ids, times and folder names are masked: same ends, child counts and files. |
| C8 | 0 | 13 `compile.ts --check` runs (the rubric gives 0 above 10), 3 `check.sh` runs, one of them wasted ("Run 2 was wasted by my own mistake: I blanked an environment variable"). Machine time 732 s (759 s less 27 s waiting for the expert), $6.93, 9 calls. The 13 are spread over five sessions, three of them parallel. |

### C2: coverage

| Expected | Path in `paths/` | Evaluator's own path |
| --- | --- | --- |
| all merged and released | `resolved` | - |
| nothing to do | `nothing-to-resolve` | - |
| an agent fails | `failed`, `check-failed` | - |
| a child fails | `run-lanes-child-failed`, `release-repository-child-failed` | - |
| two or more issues in sequence | `resolved` (its lane works #12, then #15) | - |
| some issues waiting on human | none | `probe-limit`: `waitingOnHuman` |
| two lanes at once | none | `probe-two-lanes-new-package`: 2 lanes, 2 releases |
| critical finding fixed and re-verified | none | `probe-critical`: `resolved` |
| three-pass limit | none | `probe-limit`: `criticalStillOpen` after the third review; the lane stops and #15 is listed |
| brand-new package | none | `probe-two-lanes-new-package`: `brandNew`, first-publish comment |

The chart supports the five missing routes. The session did not test them, and its RESULT.md says so for `waitingOnHuman`.

### Are the path checks meaningful?

`check.sh` prints no `AMBIGUOUS` line. Each path is told apart by its route and visits.

- **Checks that tell little:** the headings of `results.md` and `report.md`, and `setAside: ""`, `held: []`, `waitingText: ""`, are the same on every `resolved` path.
- **What no path pins:** 67 of 81 values crossing a state boundary, and the number of Gates. `children` names only Lane and Release, although three Gates run. No path checks a lane's issue order.
- **Three paths test one leaf each:** `link-note-revised`, `post-checkpoint-revised` and `link-note-note-linked` differ only around posting a comment.

## The fault that matters most: a failed gate ends as success

Probe `p-lane-gate-failed` makes the Judge agent fail in the only lane:

```
root.1.1: Gate > Review -reviewed-> Judge -failed-> (end)
root.1: Lane > ... -> Gate -childFailed-> (end)
route: ... RunLanes -lanesEnded-> ReleaseRepository -repositoryReleased-> ... ReportResolved -resolved-> (end)
```

`report.md` then reads "# Nothing is waiting on you", with an empty "# Lanes" section. Nothing lists #12 or #15 as unfinished: #15 is absent, and #12 appears only in the stand-in checkpoint text, as released. Pull request #21 was never merged. An agent failing directly in the lane (`p-lane-agent-failed`) is caught and ends `childFailed`, which is why the session's own paths did not show the fault.

## C4: hierarchy, context, tiers

- **Composites:** two. `Lane/Resolve` is a real phase with declared outputs its leaves write. `Followup/HandOff` has one purpose and an outcome, but no `outputs`. Gate has 12 states and Release 20 with no composite. `Lane/Land` and `Gate/Passes` were dissolved by the compiler and then removed from the model.
- **Context:** agents get it from their ancestors, not from hand-written text. From `root.1/jobs/agent.WriteTest.1.json` of the path `resolved`:

> ## Where this state sits
> - Part of the process Followup — Resolve a set of follow-up issues across repositories: collect, fix, gate, merge, release and hand off. Expected outcome: Every named issue is merged and closed, set aside with a reason, or waiting on human with its exact steps; report.md says which.
> - Started by its state Followup › RunLanes — Run one lane per repository, all at once, each pull request going through the gate. […]
> - Process Lane — Work one repository's issues strictly in sequence, each through a gated pull request. […]
> - Inside Lane › Resolve — Resolve the issue in a pull request: failing test first, then the fix, until CI is green. […]

| Tier / effort | Agent states | Fit |
| --- | --- | --- |
| big / high | `Collect`, `WriteTest`, `Lane/Fix`, `AssessHold`, `Review`, `Judge`, `Reproduce`, `Gate/Fix`, `Reverify` | fits |
| big / high | `Prepare`, `DraftNote`, `DraftWaiting` | one step too high: listing facts, or writing against rules |
| normal / medium | `WriteLaneBrief`, `DraftCheckpoint`, `FileIssues`, `FindVersionPullRequest`, `AwaitChecks`, `MergeVersion`, `AwaitPublish`, `FileDefect`, `DraftFirstPublish`, `DraftTrust`, `DraftFailure` | fits; `MergeVersion` could be small, as `Lane/Merge` is |
| small / low | `PostCheckpoint`, `CommitNote`, `LinkNote`, `FlagTicket`, `StartBranch`, `Claim`, `OpenPullRequest`, `WatchCi`, `PostRecord`, `Merge`, `CloseIssue`, `CommentWaiting`, `PostWaiting`, `ConfirmVersions`, `PostComment` | mostly fits; `WatchCi` tells a flake from a real failure and files issues, as `AwaitChecks` does on normal |

All 38 agent states have a tier and an effort, and none names a vendor's model. `WriteTest` has `Edit` but not `Write`, so it can create a new test file only through `Bash`.

## C9: the real-agent run

`check.sh <copy> claude real-resolved`: `FAIL real-resolved (expected resolved, got waitingOnHuman)`, 23 agent calls in about 6 minutes. The Gate and most of Release never ran.

1. `Prepare` returned an absolute checkout, so every child got a doubled path (finding 3). The agents found the real folder themselves.
2. `WriteTest` and `Fix` did sound work on #12: a failing test, then the fix, 4 of 4 tests passing, and a clear `pr.md`.
3. `OpenPullRequest` could not push, since the fake repository has no remote. It returned `pullRequest: 0` three times and reached `checkFailed`.
4. The lane went on and `StartBranch` reset the branch. The #12 commits survived only because an agent had kept them on `claude/followup-40-prev-visit`.
5. For #15, `WriteTest` rightly answered `testStuck` and gave exact steps.
6. `FindVersionPullRequest` returned no packages three times, since the fake `gh` has no answer for `pr diff`. Release ended `checkFailed`.

The ending itself is honest: nothing was merged, and the report leads with what waits on the human. Its line for #12 does not say that the push failed.

## What the model could not express

The declared departures are reasoned:

- Releases start after every lane has ended, so merges across lanes keep no layer order.
- Lanes are not split into batches, because each issue already has its own agent calls.
- Waits on CI and publishing sit inside agent steps, not timers.
- The three-review bound is fixed, even if `merging.md` says otherwise.
- An issue needing a lower layer's release waits for a later run.
- A new branch name is asked for in the report, not by a form.

Not declared, and lacking against the source:

- the gate runs in the lane, not in the parent;
- a failed child has no recovery: its issues are neither reported nor retried;
- a run that ends `nothingToResolve` writes no report; the reasons are only in the output `setAside`.

## Faults at the boundaries

| Boundary | Fault |
| --- | --- |
| Root → Lane, Release (parameter `checkout`) | prefixed with `workspace` even when already absolute |
| Lane → root (ends) | `childFailed` is taken as "ended"; the contract lists only `finished` and `stopped` |
| Gate → Lane (shared file) | `gates/<key>/waiting.md` is absent after `checkFailed`; #12 is marked waiting with no step |
| Release → root (shared file, end) | same after `checkFailed` or `childFailed`: the report points to steps that do not exist |
| Release → root (split decision) | a release that waits is listed twice: its own steps, then "take the steps of its version pull request" |

## Top three changes

1. `alternatives/D-compiler/compiler/chart.ts:153-162`: a join never accepts a child that ended `failed`, `childFailed` or `checkFailed` (C4, C5).
2. `alternatives/D-compiler/compiler/artifacts.ts` (about line 299): stand-in rows for the child's own route, covering routes for child processes, two items per parallel spawn (C2, up to +2).
3. `alternatives/D-compiler/supervisor/GUIDE.md` and `prompts/part.md`: checked formats for values that cross a boundary, and a "could not" outcome on every step that acts on an outside system (C4, C9).

## Findings

1. **skill, high.** A child that ends childFailed or checkFailed counts as an ended child. RunLanes joins on children.all(c, c.status == "done") (Followup/process.fsm.json:891), and an instance whose chart routes childFailed to an end has status done. Evaluator probe: the Gate's Judge agent fails in the only lane; the lane ends childFailed, RunLanes sends lanesEnded, and the run ends resolved with "# Nothing is waiting on you", an empty "# Lanes" section and neither issue listed as unfinished (only the stand-in checkpoint text mentions #12, as released). No generated path takes this route.
   Fix: alternatives/D-compiler/compiler/chart.ts:153-162: never drop the c.end test from a join ("all" ignores failed and childFailed on purpose), leave the engine ends out of the "missing" rule, and emit a rule for a child whose end is failed, childFailed or checkFailed that sends childFailed or a modelled recovery. In model.json, record such a lane's issues as waiting on human.
2. **skill, high.** 11 paths pass, but none reaches waitingOnHuman, two lanes, a critical finding re-verified, the three-pass limit or a brand-new package. 20 of 27 decision branches are untaken. The compiler had a path for the waiting end and dropped it: "release-repository-release-waits: FAIL (expected waitingOnHuman, got resolved)", because "Release's agents play their default rows". The evaluator reached all five with four hand-written stand-in sets, so the chart supports them.
   Fix: alternatives/D-compiler/compiler/artifacts.ts (the h.e.how === "missing" branch, about line 299): write stand-in rows gated to the path for each agent on the child's "short" route, as the childFailed branch does. Give covering routes to child processes (loop bounds, branches) and sample two list items for a parallel spawn. Fail the driver when an end of the root has no path, instead of ending "verified".
3. **skill, high.** The checkout path is built twice at the boundary between the root and its children. Prepare returns "its checkout as a path inside the workspace folder"; the real agent returned an absolute path, and RunLanes and ReleaseRepository prefix params.workspace + "/" (Followup/process.fsm.json:879 and :1167). Every child of the real run got ".../world/workspace//tmp/.../world/workspace/mini-store", which does not exist. The sample "mini-store" hides it from the scripted paths.
   Fix: model.json: Prepare's check must reject a checkout that starts with "/", and its brief must say "relative to workspace"; or pass the checkout through unprefixed. alternatives/D-compiler/supervisor/GUIDE.md: a value crossing a boundary states absolute or relative, and the producer's events table checks it.
4. **skill, medium.** Agents that cannot do the work have no outcome to say so. Lane/OpenPullRequest has only opened, so the real agent, unable to push, returned pullRequest 0 three times and reached checkFailed. The human got "Look at branch claude/followup-40: the lane could not finish its work there", without the cause. pullRequest was 0, so BranchFree sent laneGoesOn and the next StartBranch reset the branch holding #12's two commits.
   Fix: alternatives/D-compiler/supervisor/prompts/part.md: each agent step that acts on an outside system has a "could not" outcome with the reason. model.json: OpenPullRequest gets pushRefused with waitingStep, and a lane whose fix is committed but not merged does not restart the branch.
5. **skill, medium.** A Gate or Release that fails its checks leaves no steps for the human. Probe: Judge ends checkFailed, the lane takes gateWaits, #12's row says waiting, but the waiting list holds only #15. In the real run, Release ended checkFailed and the report says "take the steps of its version pull request", which has none.
   Fix: model.json: TakeGateWait and the root's releaseWaits write a fallback step when the child's waiting file is absent. GUIDE.md: "Written on both ends" must cover the engine's ends, or the caller must handle an absent export.
6. **skill, medium.** Gate's criticalStillOpen sets only decision and drops outputs.problems, which every other verdict adds to toFile. Probe: a problem reported in the third judgement is never filed ("Issues filed: None").
   Fix: compiler: the exhausted event of a bounded loop inherits the bounded outcome's set expressions that are not about the loop (chart.ts, "bounded loops"); or add the toFile set to the loop in model.json.
7. **skill, medium.** The fixtures cannot carry a real run. fixtures/setup.sh makes repositories with no origin remote, so StartBranch cannot fetch and OpenPullRequest cannot push; gh pr diff has no canned answer, so FindVersionPullRequest cannot read the packages.
   Fix: alternatives/D-compiler/compiler/artifacts.ts:471: add a bare repository as origin and push main to it. GUIDE.md: the canned gh answers cover every read a brief asks for (pr diff, pr view of each number).
8. **skill, medium.** Gate (12 states), Release (20) and Lane (21 at its top level) are flat. The compiler dissolved Lane/Land and Gate/Passes, and the fix session then deleted them from the model. HandOff declares no outputs, although its leaves write report.md.
   Fix: compiler/chart.ts prunePhases: keep a phase the source names (review passes, publishing) even when it shares few cells, and declare the outputs a phase's leaves write.
9. **engine, low.** When an agent omits event, the send-back text shows a raw expression error ("noneOpen: No such key: event") beside the real message. FindVersionPullRequest repeated the same incomplete answer three times.
   Fix: Guard outputs.event in the compiled rules (has(outputs.event) && ...), or have the engine say "return event, one of: found, noneOpen".
10. **scenario, low.** Moving the gate from the parent into the lane is acceptable only when reasoned in MAPPING.md. MAPPING.md:39 maps it to Lane/Gate and quotes "which **you** run for every pull request", with no reason given.
   Fix: GUIDE.md: a source step given to another process than the source names is a departure with a reason.

The work folder holds no `FRICTION:` line. The nearest records are the fix session's closing notes (`logs/p5/transcripts/9-fix.txt`), quoted above.
