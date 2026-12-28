# RESULT

**Unverified**: 5 process(es) compiled by the Formalize3 compiler from `model.json` (7026 lines) into 152 files (68413 lines). 65 generated path(s) pass; 13 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: FollowUp, Gate, Lane, Layers, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (FollowUp 62 pairs, 18 covering routes; Gate 31 pairs, 10 covering routes; Lane 46 pairs, 19 covering routes; Layers 12 pairs, 4 covering routes; Release 48 pairs, 14 covering routes; 29 ms)
cases: ok (85 table leaves, 42007 cases, 64 from cases.json; 9161 ms)
  paths-needed: 89 crossings, 45 covered, 44 no path checks; keep 7 of 79 paths: attach-failed, collect-none-to-work-sets, gate-glance-revise-elsewhere, lane-guide-guidance-given-twice-elsewhere, real-label-marked, release-confirm-revise, release-watch-job-failed-again-waiting-on-human
  NEEDED      FollowUp: var laneFailure (LanesChildFailed → ListFailed): no path checks it where it is used
  NEEDED      FollowUp: var layersFailure (ReleasesChildFailed → ListFailed): no path checks it where it is used
  NEEDED      FollowUp: file failed.md (ListFailed → AnyFailed, HoldFailed, HoldFailedStopped): no path checks it where it is used
  NEEDED      FollowUp: file failure-reasons.md (ListFailed → HoldFailed): no path checks it where it is used
  NEEDED      FollowUp: parameter checkout of Lane (Lanes → Lane/Brief, Lane/GatePr): no path checks it where it is used
  NEEDED      FollowUp: parameter startBranch of Lane (Lanes → Lane/Brief): no path checks it where it is used
  NEEDED      FollowUp: parameter issues of Lane (Lanes → Lane/Brief, Lane/TakeNext, Lane/AskBranch): no path checks it where it is used
  NEEDED      FollowUp: parameter released of Lane (Lanes → Lane/TakeNext): no path checks it where it is used
  NEEDED      FollowUp: parameter blockedBranches of Lane (Lanes → Lane/Brief): no path checks it where it is used
  NEEDED      FollowUp: parameter deferred of Lane (Lanes → Lane/Brief): no path checks it where it is used
  NEEDED      FollowUp: parameter workspace of Lane (Lanes → Lane/GatePr): no path checks it where it is used
  NEEDED      FollowUp: parameter lanes of Layers (Releases → Layers/OrderLayers, Layers/HeldIssues, Layers/ReleaseLayer): no path checks it where it is used
  NEEDED      FollowUp: parameter repos of Layers (Releases → Layers/HeldIssues, Layers/ReleaseLayer): no path checks it where it is used
  NEEDED      FollowUp: parameter lostClaims of Layers (Releases → Layers/HeldIssues): no path checks it where it is used
  NEEDED      FollowUp: parameter workspace of Layers (Releases → Layers/HeldIssues, Layers/ReleaseLayer): no path checks it where it is used
  NEEDED      Gate: var filed (Judge → PublishPass, PublishHold): no path checks it where it is used
  NEEDED      Gate: var holdWhy (Judge, Fix, Glance, ReviewStopped, JudgeStopped, FixStopped, GlanceStopped → PublishHold): no path checks it where it is used
  NEEDED      Gate: var acceptedNewHead (Fix → FixStopped): no path checks it where it is used
  NEEDED      Lane: var noBranch (Brief, AskBranch, AskBranchLate → TakeNext): no path checks it where it is used
  NEEDED      Lane: var guided (TakeNext, Work → Work): no path checks it where it is used
  NEEDED      Lane: var acceptedPr (TakeNext, Work → WorkStopped): no path checks it where it is used
  NEEDED      Lane: var acceptedStuckNote (Work → WorkStopped): no path checks it where it is used
  NEEDED      Lane: var head (Work → GatePr): no path checks it where it is used
  NEEDED      Lane: parameter repo of Gate (GatePr → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
  NEEDED      Lane: parameter pr of Gate (GatePr → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
  NEEDED      Layers: var layersLeft (OrderLayers, NextLayer → NextLayer): no path checks it where it is used
  NEEDED      Layers: var layerNow (NextLayer → HeldIssues, ReleaseLayer, HeldIssuesChildFailed, ReleaseLayerChildFailed): no path checks it where it is used
  NEEDED      Layers: parameter repo of Lane (HeldIssues → Lane/Brief, Lane/TakeNext, Lane/AskBranch, Lane/GatePr, Lane/TakePass, Lane/TakeHold, Lane/PublishMerged, Lane/PublishWaiting): no path checks it where it is used
  NEEDED      Layers: parameter checkout of Lane (HeldIssues → Lane/Brief, Lane/GatePr): no path checks it where it is used
  NEEDED      Layers: parameter startBranch of Lane (HeldIssues → Lane/Brief): no path checks it where it is used
  NEEDED      Layers: parameter issues of Lane (HeldIssues → Lane/Brief, Lane/TakeNext, Lane/AskBranch): no path checks it where it is used
  NEEDED      Layers: parameter round of Lane (HeldIssues → Lane/PublishMerged, Lane/PublishWaiting): no path checks it where it is used
  NEEDED      Layers: parameter released of Lane (HeldIssues → Lane/TakeNext): no path checks it where it is used
  NEEDED      Layers: parameter blockedBranches of Lane (HeldIssues → Lane/Brief): no path checks it where it is used
  NEEDED      Layers: parameter waitingBefore of Lane (HeldIssues → Lane/TakeNext, Lane/PublishMerged, Lane/PublishWaiting): no path checks it where it is used
  NEEDED      Layers: parameter deferred of Lane (HeldIssues → Lane/Brief): no path checks it where it is used
  NEEDED      Layers: parameter workspace of Lane (HeldIssues → Lane/GatePr): no path checks it where it is used
  NEEDED      Layers: parameter repo of Release (ReleaseLayer → Release/GateVersion, Release/TakePass, Release/TakeHold, Release/PublishReleased, Release/PublishNone, Release/PublishStopped): no path checks it where it is used
  NEEDED      Layers: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      Layers: parameter workspace of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      Release: var newPackages (Find → NewPackages): no path checks it where it is used
  NEEDED      Release: var head (Find → GateVersion): no path checks it where it is used
  NEEDED      Release: parameter repo of Gate (GateVersion → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
  NEEDED      Release: parameter pr of Gate (GateVersion → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
  branches: 20 decision branches, 12 taken by a path
  BRANCH      FollowUp/AnyFailed:someFailed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      FollowUp/AnyWaiting:none: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/FixKind:critical: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/FixKind:other: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/TakeNext:noBranchLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/TakeNext:branchBlocked: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/NewPackages:brandNew: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/NewPackages:known: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       attach-failed (workStopped)
PASS       attach-stopped (workStopped)
NOT ENDED  checkpoint-failed (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       checkpoint-stopped (waitingOnHuman)
PASS       claim-check-failed (workStopped)
PASS       claim-failed (workStopped)
PASS       collect-failed (workStopped)
PASS       collect-none-to-work-sets (nothingToDo)
NOT ENDED  collect-revised (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Collect (running, FollowUp)
PASS       gate-fix-revise-elsewhere (waitingOnHuman)
NOT ENDED  gate-fix-revise-waiting-on-human (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       gate-fix-stopped-fix-stopped-elsewhere (waitingOnHuman)
PASS       gate-glance-matches-elsewhere (waitingOnHuman)
PASS       gate-glance-matches-waiting-on-human (waitingOnHuman)
PASS       gate-glance-revise-elsewhere (waitingOnHuman)
NOT ENDED  gate-glance-revise-waiting-on-human (expected waitingOnHuman; waits on nothing: root.2 Lane/Brief;root.1 Lane/Brief;FollowUp/Lanes)
    status: running
    root: FollowUp/Lanes (running, FollowUp)
    root.1: Lane/Resolve/Work (running, Lane)
    root.2: Lane/Resolve/Work (running, Lane)
PASS       gate-glance-still-mismatch-elsewhere (waitingOnHuman)
PASS       gate-glance-stopped-glance-stopped-elsewhere (waitingOnHuman)
PASS       gate-judge-critical-asked-twice-elsewhere (waitingOnHuman)
NOT ENDED  gate-judge-critical-asked-twice-waiting-on-human (expected waitingOnHuman; waits on nothing: root.2 Lane/TakeNext;root.1 Lane/Resolve/Work;FollowUp/Lanes)
    status: running
    root: FollowUp/Lanes (running, FollowUp)
    root.1: Lane/Resolve/GatePr (running, Lane)
    root.1.1: Gate/Passes/Review (running, Gate)
    root.2: Lane/Resolve/Work (running, Lane)
PASS       gate-judge-critical-still-open-elsewhere (waitingOnHuman)
NOT ENDED  gate-judge-revise-elsewhere (expected waitingOnHuman; waits on nothing: FollowUp/Collect)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       gate-judge-revise-waiting-on-human (waitingOnHuman)
PASS       gate-judge-stopped-judge-stopped-elsewhere (waitingOnHuman)
NOT ENDED  gate-review-revise-elsewhere (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       gate-review-revise-waiting-on-human (waitingOnHuman)
PASS       gate-review-stopped-review-stopped-elsewhere (waitingOnHuman)
PASS       label-failed (waitingOnHuman)
PASS       label-marked (waitingOnHuman)
PASS       label-revised (waitingOnHuman)
PASS       label-stopped (waitingOnHuman)
PASS       lane-guide-guidance-given-twice-elsewhere (waitingOnHuman)
PASS       lane-guide-guidance-given-twice-waiting-on-human (waitingOnHuman)
PASS       lane-guide-human-needed-elsewhere (waitingOnHuman)
NOT ENDED  lane-guide-revise-elsewhere (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       lane-guide-revise-waiting-on-human (waitingOnHuman)
PASS       lane-guide-stopped-guide-stopped-elsewhere (waitingOnHuman)
PASS       lane-land-not-merged-elsewhere (waitingOnHuman)
NOT ENDED  lane-land-revise-elsewhere (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       lane-land-revise-waiting-on-human (waitingOnHuman)
PASS       lane-land-stopped-land-stopped-elsewhere (waitingOnHuman)
PASS       lane-mark-waiting-revise-elsewhere (waitingOnHuman)
NOT ENDED  lane-mark-waiting-stopped-mark-waiting-stopped-twice-elsewhere (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
NOT ENDED  lane-work-revise-elsewhere (expected waitingOnHuman; waits on nothing: root.2 Lane/Resolve/Work;root.1 Lane/Resolve/Work;FollowUp/Lanes)
    status: running
    root: FollowUp/Lanes (running, FollowUp)
    root.1: Lane/Resolve/GatePr (running, Lane)
    root.1.1: Gate/Passes/Review (running, Gate)
    root.2: Lane/Resolve/GatePr (running, Lane)
    root.2.1: Gate/Passes/Review (running, Gate)
NOT ENDED  lane-work-revise-waiting-on-human (expected waitingOnHuman; waits on nothing: FollowUp/undefined)
    status: running
    root: FollowUp/Prepare/Claim (running, FollowUp)
PASS       lane-work-stopped-work-stopped-elsewhere (waitingOnHuman)
PASS       lane-work-stuck-again-elsewhere (waitingOnHuman)
PASS       lanes-some-waiting (waitingOnHuman)
NOT ENDED  note-failed (expected waitingOnHuman; waits on nothing: FollowUp/Prepare/Attach)
    status: running
    root: FollowUp/Lanes (running, FollowUp)
    root.1: Lane/Brief (running, Lane)
    root.2: Lane/Brief (running, Lane)
PASS       note-note-linked-some (waitingOnHuman)
PASS       note-stopped (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       record-aside-check-failed (nothingToDo)
PASS       record-aside-failed (nothingToDo)
PASS       record-aside-no-ticket (nothingToDo)
PASS       record-aside-revised (nothingToDo)
PASS       release-ask-human-revise-waiting-on-human (waitingOnHuman)
PASS       release-ask-human-stopped-ask-human-stopped-waiting-on-human (waitingOnHuman)
PASS       release-confirm-not-served-waiting-on-human (waitingOnHuman)
PASS       release-confirm-revise (allResolved)
PASS       release-confirm-stopped-confirm-stopped-waiting-on-human (waitingOnHuman)
PASS       release-find-found (allResolved)
PASS       release-find-not-ready-waiting-on-human (waitingOnHuman)
PASS       release-find-revise-waiting-on-human (waitingOnHuman)
PASS       release-find-stopped-find-stopped-waiting-on-human (waitingOnHuman)
PASS       release-merge-revise (allResolved)
PASS       release-merge-stopped-merge-stopped-waiting-on-human (waitingOnHuman)
PASS       release-merge-version-not-merged-waiting-on-human (waitingOnHuman)
PASS       release-new-packages-brand-new-waiting-on-human (waitingOnHuman)
PASS       release-rerun-rerun (allResolved)
PASS       release-rerun-revise (allResolved)
PASS       release-rerun-stopped-rerun-stopped-waiting-on-human (waitingOnHuman)
PASS       release-watch-job-failed-again-waiting-on-human (waitingOnHuman)
PASS       release-watch-no-trust-waiting-on-human (waitingOnHuman)
PASS       release-watch-revise (allResolved)
PASS       release-watch-stopped-watch-stopped-waiting-on-human (waitingOnHuman)
PASS       waiting-on-human (waitingOnHuman)
PASS       work-stopped (workStopped)
  unproved  FollowUp: 13 of 62 pair(s) no path's trace takes, each on a covering route: Lanes:childFailed, Releases:childFailed, LanesChildFailed:lanesChildFailed, ReleasesChildFailed:releasesChildFailed, HandOff/Leftovers/AnyFailed:someFailed, HandOff/Leftovers/HoldFailed:failuresHeld, HandOff/Leftovers/HoldFailed:revise, HandOff/Leftovers/HoldFailed:failed, HandOff/Leftovers/HoldFailedStopped:holdFailedStopped, HandOff/Checkpoint:failed, HandOff/Leftovers/HoldFailed:checkFailed, HandOff/Note:failed …
  unproved  Gate: 4 of 31 pair(s) no path's trace takes, each on a covering route: Passes/Review:checkFailed, Passes/Judge:checkFailed, Passes/Fix:checkFailed, Passes/Glance:checkFailed
  unproved  Lane: 16 of 46 pair(s) no path's trace takes, each on a covering route: TakeNext:noBranchLeft, TakeNext:branchBlocked, MarkWaiting:failed, AskBranch:branchGiven, AskBranch:noBranchGiven, AskBranch:deadlinePassed, AskBranch:reask, Resolve/Work:revise, MarkWaitingStopped:markWaitingStopped, AskBranchLate:branchUnanswered, Resolve/GatePr:childFailed, MarkWaiting:checkFailed …
  unproved  Layers: 4 of 12 pair(s) no path's trace takes, each on a covering route: HeldIssues:childFailed, ReleaseLayer:childFailed, HeldIssuesChildFailed:heldIssuesChildFailed, ReleaseLayerChildFailed:releaseLayerChildFailed
  unproved  Release: 8 of 48 pair(s) no path's trace takes, each on a covering route: GateVersion:childFailed, GateVersionChildFailed:gateVersionChildFailed, Find:checkFailed, AskHuman:checkFailed, Publish/Merge:checkFailed, Publish/Watch:checkFailed, Publish/Confirm:checkFailed, Publish/Rerun:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   FollowUp/AnyFailed: no generated path sends someFailed (a path made for it stops: AnyFailed sends noneFailed, not someFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: FollowUp/HoldFailed (no generated path sends failuresHeld); FollowUp/HoldFailedStopped (no generated path sends holdFailedStopped)
COVER   FollowUp/AnyWaiting: no generated path sends none (a path made for it stops: AnyWaiting sends some, not none): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   FollowUp/LanesChildFailed: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   FollowUp/ReleasesChildFailed: no generated path sends releasesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Layers/HeldIssuesChildFailed: no generated path sends heldIssuesChildFailed (a path made for it stops: Releases: Layers never sends HeldIssuesChildFailed:heldIssuesChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Layers/ReleaseLayerChildFailed: no generated path sends releaseLayerChildFailed (a path made for it stops: Releases: Layers never sends ReleaseLayerChildFailed:releaseLayerChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/TakeNext: no generated path sends noBranchLeft, branchBlocked (noBranchLeft: a path made for it stops: Lanes: Lane never sends TakeNext:noBranchLeft; branchBlocked: a path made for it stops: Lanes: Lane never sends TakeNext:branchBlocked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/AskBranch: no generated path sends branchGiven (a path made for it stops: Lanes: Lane never sends AskBranch:branchGiven): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/AskBranchLate: no generated path sends branchUnanswered (a path made for it stops: Lanes: Lane never sends AskBranchLate:branchUnanswered): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/GatePrChildFailed: no generated path sends gatePrChildFailed (a path made for it stops: Lanes: Lane never sends GatePrChildFailed:gatePrChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Release/GateVersionChildFailed: no generated path sends gateVersionChildFailed (a path made for it stops: Releases: Layers never sends GateVersionChildFailed:gateVersionChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues:heldWaiting > ReleaseLayer Release never sends GateVersionChildFailed:gateVersionChildFailed)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   FollowUp/TellStopped: told → the end workStopped: sent as workStopped
EVENT   Layers/ReportLayers: layersReported → the end layersDone: sent as layersDone
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

The library was not reviewed.

## Findings

- untested `cover:FollowUp/AnyFailed`: no generated path sends someFailed (a path made for it stops: AnyFailed sends noneFailed, not someFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: FollowUp/HoldFailed (no generated path sends failuresHeld); FollowUp/HoldFailedStopped (no generated path sends holdFailedStopped)
- untested `cover:FollowUp/AnyWaiting`: no generated path sends none (a path made for it stops: AnyWaiting sends some, not none): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:FollowUp/LanesChildFailed`: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:FollowUp/ReleasesChildFailed`: no generated path sends releasesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Layers/HeldIssuesChildFailed`: no generated path sends heldIssuesChildFailed (a path made for it stops: Releases: Layers never sends HeldIssuesChildFailed:heldIssuesChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Layers/ReleaseLayerChildFailed`: no generated path sends releaseLayerChildFailed (a path made for it stops: Releases: Layers never sends ReleaseLayerChildFailed:releaseLayerChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/TakeNext`: no generated path sends noBranchLeft, branchBlocked (noBranchLeft: a path made for it stops: Lanes: Lane never sends TakeNext:noBranchLeft; branchBlocked: a path made for it stops: Lanes: Lane never sends TakeNext:branchBlocked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/AskBranch`: no generated path sends branchGiven (a path made for it stops: Lanes: Lane never sends AskBranch:branchGiven): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/AskBranchLate`: no generated path sends branchUnanswered (a path made for it stops: Lanes: Lane never sends AskBranchLate:branchUnanswered): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/GatePrChildFailed`: no generated path sends gatePrChildFailed (a path made for it stops: Lanes: Lane never sends GatePrChildFailed:gatePrChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Release/GateVersionChildFailed`: no generated path sends gateVersionChildFailed (a path made for it stops: Releases: Layers never sends GateVersionChildFailed:gateVersionChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues:heldWaiting > ReleaseLayer Release never sends GateVersionChildFailed:gateVersionChildFailed)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:FollowUp`: var laneFailure (LanesChildFailed → ListFailed): no path checks it where it is used
- unchecked `needed:FollowUp`: var layersFailure (ReleasesChildFailed → ListFailed): no path checks it where it is used
- unchecked `needed:FollowUp`: file failed.md (ListFailed → AnyFailed, HoldFailed, HoldFailedStopped): no path checks it where it is used
- unchecked `needed:FollowUp`: file failure-reasons.md (ListFailed → HoldFailed): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter checkout of Lane (Lanes → Lane/Brief, Lane/GatePr): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter startBranch of Lane (Lanes → Lane/Brief): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter issues of Lane (Lanes → Lane/Brief, Lane/TakeNext, Lane/AskBranch): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter released of Lane (Lanes → Lane/TakeNext): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter blockedBranches of Lane (Lanes → Lane/Brief): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter deferred of Lane (Lanes → Lane/Brief): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter workspace of Lane (Lanes → Lane/GatePr): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter lanes of Layers (Releases → Layers/OrderLayers, Layers/HeldIssues, Layers/ReleaseLayer): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter repos of Layers (Releases → Layers/HeldIssues, Layers/ReleaseLayer): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter lostClaims of Layers (Releases → Layers/HeldIssues): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter workspace of Layers (Releases → Layers/HeldIssues, Layers/ReleaseLayer): no path checks it where it is used
- unchecked `needed:Gate`: var filed (Judge → PublishPass, PublishHold): no path checks it where it is used
- unchecked `needed:Gate`: var holdWhy (Judge, Fix, Glance, ReviewStopped, JudgeStopped, FixStopped, GlanceStopped → PublishHold): no path checks it where it is used
- unchecked `needed:Gate`: var acceptedNewHead (Fix → FixStopped): no path checks it where it is used
- unchecked `needed:Lane`: var noBranch (Brief, AskBranch, AskBranchLate → TakeNext): no path checks it where it is used
- unchecked `needed:Lane`: var guided (TakeNext, Work → Work): no path checks it where it is used
- unchecked `needed:Lane`: var acceptedPr (TakeNext, Work → WorkStopped): no path checks it where it is used
- unchecked `needed:Lane`: var acceptedStuckNote (Work → WorkStopped): no path checks it where it is used
- unchecked `needed:Lane`: var head (Work → GatePr): no path checks it where it is used
- unchecked `needed:Lane`: parameter repo of Gate (GatePr → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
- unchecked `needed:Lane`: parameter pr of Gate (GatePr → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
- unchecked `needed:Layers`: var layersLeft (OrderLayers, NextLayer → NextLayer): no path checks it where it is used
- unchecked `needed:Layers`: var layerNow (NextLayer → HeldIssues, ReleaseLayer, HeldIssuesChildFailed, ReleaseLayerChildFailed): no path checks it where it is used
- unchecked `needed:Layers`: parameter repo of Lane (HeldIssues → Lane/Brief, Lane/TakeNext, Lane/AskBranch, Lane/GatePr, Lane/TakePass, Lane/TakeHold, Lane/PublishMerged, Lane/PublishWaiting): no path checks it where it is used
- unchecked `needed:Layers`: parameter checkout of Lane (HeldIssues → Lane/Brief, Lane/GatePr): no path checks it where it is used
- unchecked `needed:Layers`: parameter startBranch of Lane (HeldIssues → Lane/Brief): no path checks it where it is used
- unchecked `needed:Layers`: parameter issues of Lane (HeldIssues → Lane/Brief, Lane/TakeNext, Lane/AskBranch): no path checks it where it is used
- unchecked `needed:Layers`: parameter round of Lane (HeldIssues → Lane/PublishMerged, Lane/PublishWaiting): no path checks it where it is used
- unchecked `needed:Layers`: parameter released of Lane (HeldIssues → Lane/TakeNext): no path checks it where it is used
- unchecked `needed:Layers`: parameter blockedBranches of Lane (HeldIssues → Lane/Brief): no path checks it where it is used
- unchecked `needed:Layers`: parameter waitingBefore of Lane (HeldIssues → Lane/TakeNext, Lane/PublishMerged, Lane/PublishWaiting): no path checks it where it is used
- unchecked `needed:Layers`: parameter deferred of Lane (HeldIssues → Lane/Brief): no path checks it where it is used
- unchecked `needed:Layers`: parameter workspace of Lane (HeldIssues → Lane/GatePr): no path checks it where it is used
- unchecked `needed:Layers`: parameter repo of Release (ReleaseLayer → Release/GateVersion, Release/TakePass, Release/TakeHold, Release/PublishReleased, Release/PublishNone, Release/PublishStopped): no path checks it where it is used
- unchecked `needed:Layers`: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:Layers`: parameter workspace of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:Release`: var newPackages (Find → NewPackages): no path checks it where it is used
- unchecked `needed:Release`: var head (Find → GateVersion): no path checks it where it is used
- unchecked `needed:Release`: parameter repo of Gate (GateVersion → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
- unchecked `needed:Release`: parameter pr of Gate (GateVersion → Gate/PublishPass, Gate/PublishHold): no path checks it where it is used
- writer `path:checkpoint-failed`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: `Checkpoint` sends `failed`)
- writer `path:collect-revised`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: the check sends a malformed answer back once: `Collect`, `Claim`, `Attach`, `Checkpoint`)
- writer `path:gate-fix-revise-waiting-on-human`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: one Gate: the check sends `Fix`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman`)
- writer `path:gate-glance-revise-waiting-on-human`: expected waitingOnHuman; waits on nothing: root.2 Lane/Brief;root.1 Lane/Brief;FollowUp/Lanes (this path: one Gate: the check sends `Glance`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman`)
- writer `path:gate-judge-critical-asked-twice-waiting-on-human`: expected waitingOnHuman; waits on nothing: root.2 Lane/TakeNext;root.1 Lane/Resolve/Work;FollowUp/Lanes (this path: one Gate: loop `passes` taken twice, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman`)
- writer `path:gate-judge-revise-elsewhere`: expected waitingOnHuman; waits on nothing: FollowUp/Collect (this path: one Gate: the check sends `Judge`'s malformed answer back once, on the route of `lanes-some-waiting`)
- writer `path:gate-review-revise-elsewhere`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: one Gate: the check sends `Review`'s malformed answer back once, on the route of `lanes-some-waiting`)
- writer `path:lane-guide-revise-elsewhere`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: one Lane: the check sends `Guide`'s malformed answer back once, on the route of `lanes-some-waiting`)
- writer `path:lane-land-revise-elsewhere`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: one Lane: the check sends `Land`'s malformed answer back once, on the route of `lanes-some-waiting`)
- writer `path:lane-mark-waiting-stopped-mark-waiting-stopped-twice-elsewhere`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: one Lane: `MarkWaitingStopped` sends `markWaitingStopped` back to `TakeNext` twice, on the route of `lanes-some-waiting`)
- contested `path:lane-work-revise-elsewhere`: expected waitingOnHuman; waits on nothing: root.2 Lane/Resolve/Work;root.1 Lane/Resolve/Work;FollowUp/Lanes (this path: one Lane: the check sends `Work`'s malformed answer back once, on the route of `lanes-some-waiting`) The writer's reason: The run was cut off at FollowUp/Prepare/Claim, before any lane had started, so before the part this path tests. Every path that starts lanes passes the same first steps. The round before did not report this path, and only departures were added to the model since, no step or rule. That points to runs cut short by a time limit on a loaded machine (load 19.3 on 4 cores when read), not to the model. This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone, or with fewer at once; if it stops at the same place, the finding stands.
- writer `path:lane-work-revise-waiting-on-human`: expected waitingOnHuman; waits on nothing: FollowUp/undefined (this path: one Lane: the check sends `Work`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman`)
- writer `path:note-failed`: expected waitingOnHuman; waits on nothing: FollowUp/Prepare/Attach (this path: `Note` sends `failed`)
- contested `items-alike:Layers/HeldIssues.spawn.itemKey`: two items of HeldIssues that read alike ("Scratched door!" and "scratched door", two people of one name) would both write lanes/${slug(params.repo)}-${params.round}.md, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, `vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1`, with a message that asks to tell them apart), or give each child its place as a parameter (`"id": "string(index + 1)"`) and name the file by it The writer's reason: FollowUp.Collect makes the list and refuses two lanes whose repository names give the same slug; Layers gets that list unchanged.
- contested `items-alike:Layers/ReleaseLayer.spawn.itemKey`: two items of ReleaseLayer that read alike ("Scratched door!" and "scratched door", two people of one name) would both write releases/${slug(params.repo)}.md, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, `vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1`, with a message that asks to tell them apart), or give each child its place as a parameter (`"id": "string(index + 1)"`) and name the file by it The writer's reason: FollowUp.Collect makes the list and refuses two lanes whose repository names give the same slug; Layers gets that list unchanged.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `label-marked` | `waitingOnHuman` | `Label` sends `marked` back to `Report` once |
| `attach-stopped` | `workStopped` | `AttachStopped` sends `attachStopped` back to `TellStopped` once |
| `checkpoint-stopped` | `waitingOnHuman` | `CheckpointStopped` sends `checkpointStopped` back to `Report` once |
| `note-stopped` | `waitingOnHuman` | `NoteStopped` sends `noteStopped` back to `Report` once |
| `label-stopped` | `waitingOnHuman` | `LabelStopped` sends `labelStopped` back to `Report` once |
| `collect-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `Collect`, `Claim`, `Attach`, `Checkpoint` |
| `label-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `Label` |
| `record-aside-revised` | `nothingToDo` | the check sends a malformed answer back once: `RecordAside` |
| `collect-failed` | `workStopped` | `Collect` sends `failed` |
| `claim-check-failed` | `workStopped` | `Claim` sends `checkFailed` |
| `claim-failed` | `workStopped` | `Claim` sends `failed` |
| `attach-failed` | `workStopped` | `Attach` sends `failed` |
| `lanes-some-waiting` | `waitingOnHuman` | `Lanes` sends `someWaiting` |
| `checkpoint-failed` | `waitingOnHuman` | `Checkpoint` sends `failed` |
| `note-failed` | `waitingOnHuman` | `Note` sends `failed` |
| `label-failed` | `waitingOnHuman` | `Label` sends `failed` |
| `record-aside-no-ticket` | `nothingToDo` | `RecordAside` sends `noTicket` |
| `record-aside-check-failed` | `nothingToDo` | `RecordAside` sends `checkFailed` |
| `record-aside-failed` | `nothingToDo` | `RecordAside` sends `failed` |
| `collect-none-to-work-sets` | `nothingToDo` | `Collect` sets `rootTicket` where `has(outputs.ticketFound)` |
| `lane-work-stuck-again-elsewhere` | `waitingOnHuman` | one Lane: loop `guided` spent, `Work` sends `stuckAgain`, on the route of `lanes-some-waiting` |
| `lane-guide-guidance-given-twice-elsewhere` | `waitingOnHuman` | one Lane: `Guide` sends `guidanceGiven` back to `Work` twice, on the route of `lanes-some-waiting` |
| `lane-mark-waiting-stopped-mark-waiting-stopped-twice-elsewhere` | `waitingOnHuman` | one Lane: `MarkWaitingStopped` sends `markWaitingStopped` back to `TakeNext` twice, on the route of `lanes-some-waiting` |
| `lane-guide-human-needed-elsewhere` | `waitingOnHuman` | one Lane: `Guide` sends `humanNeeded`, on the route of `lanes-some-waiting` |
| `lane-land-not-merged-elsewhere` | `waitingOnHuman` | one Lane: `Land` sends `notMerged`, on the route of `lanes-some-waiting` |
| `lane-work-stopped-work-stopped-elsewhere` | `waitingOnHuman` | one Lane: `WorkStopped` sends `workStopped`, on the route of `lanes-some-waiting` |
| `lane-guide-stopped-guide-stopped-elsewhere` | `waitingOnHuman` | one Lane: `GuideStopped` sends `guideStopped`, on the route of `lanes-some-waiting` |
| `lane-land-stopped-land-stopped-elsewhere` | `waitingOnHuman` | one Lane: `LandStopped` sends `landStopped`, on the route of `lanes-some-waiting` |
| `lane-work-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `Work`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `lane-guide-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `Guide`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `lane-land-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `Land`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `lane-mark-waiting-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `MarkWaiting`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `gate-judge-critical-still-open-elsewhere` | `waitingOnHuman` | one Gate: loop `passes` spent, `Judge` sends `criticalStillOpen`, on the route of `lanes-some-waiting` |
| `gate-glance-still-mismatch-elsewhere` | `waitingOnHuman` | one Gate: loop `glances` spent, `Glance` sends `stillMismatch`, on the route of `lanes-some-waiting` |
| `gate-judge-critical-asked-twice-elsewhere` | `waitingOnHuman` | one Gate: loop `passes` taken twice, on the route of `lanes-some-waiting` |
| `gate-glance-matches-elsewhere` | `waitingOnHuman` | one Gate: `Glance` sends `matches`, on the route of `lanes-some-waiting` |
| `gate-review-stopped-review-stopped-elsewhere` | `waitingOnHuman` | one Gate: `ReviewStopped` sends `reviewStopped`, on the route of `lanes-some-waiting` |
| `gate-judge-stopped-judge-stopped-elsewhere` | `waitingOnHuman` | one Gate: `JudgeStopped` sends `judgeStopped`, on the route of `lanes-some-waiting` |
| `gate-fix-stopped-fix-stopped-elsewhere` | `waitingOnHuman` | one Gate: `FixStopped` sends `fixStopped`, on the route of `lanes-some-waiting` |
| `gate-glance-stopped-glance-stopped-elsewhere` | `waitingOnHuman` | one Gate: `GlanceStopped` sends `glanceStopped`, on the route of `lanes-some-waiting` |
| `gate-review-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Review`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `gate-judge-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Judge`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `gate-fix-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Fix`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `gate-glance-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Glance`'s malformed answer back once, on the route of `lanes-some-waiting` |
| `release-find-found` | `allResolved` | one Release: `Find` sends `found`, on the route of `all-resolved` |
| `release-rerun-rerun` | `allResolved` | one Release: `Rerun` sends `rerun`, on the route of `all-resolved` |
| `release-merge-revise` | `allResolved` | one Release: the check sends `Merge`'s malformed answer back once, on the route of `all-resolved` |
| `release-watch-revise` | `allResolved` | one Release: the check sends `Watch`'s malformed answer back once, on the route of `all-resolved` |
| `release-rerun-revise` | `allResolved` | one Release: the check sends `Rerun`'s malformed answer back once, on the route of `all-resolved` |
| `release-confirm-revise` | `allResolved` | one Release: the check sends `Confirm`'s malformed answer back once, on the route of `all-resolved` |
| `note-note-linked-some` | `waitingOnHuman` | `Note` sends `noteLinked`; there `AnyWaiting` sends `some` |
| `lane-guide-guidance-given-twice-waiting-on-human` | `waitingOnHuman` | one Lane: `Guide` sends `guidanceGiven` back to `Work` twice, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `lane-work-revise-waiting-on-human` | `waitingOnHuman` | one Lane: the check sends `Work`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `lane-guide-revise-waiting-on-human` | `waitingOnHuman` | one Lane: the check sends `Guide`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `lane-land-revise-waiting-on-human` | `waitingOnHuman` | one Lane: the check sends `Land`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `gate-judge-critical-asked-twice-waiting-on-human` | `waitingOnHuman` | one Gate: loop `passes` taken twice, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `gate-glance-matches-waiting-on-human` | `waitingOnHuman` | one Gate: `Glance` sends `matches`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `gate-review-revise-waiting-on-human` | `waitingOnHuman` | one Gate: the check sends `Review`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `gate-judge-revise-waiting-on-human` | `waitingOnHuman` | one Gate: the check sends `Judge`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `gate-fix-revise-waiting-on-human` | `waitingOnHuman` | one Gate: the check sends `Fix`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `gate-glance-revise-waiting-on-human` | `waitingOnHuman` | one Gate: the check sends `Glance`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-watch-job-failed-again-waiting-on-human` | `waitingOnHuman` | one Release: loop `reruns` spent, `Watch` sends `jobFailedAgain`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-find-not-ready-waiting-on-human` | `waitingOnHuman` | one Release: `Find` sends `notReady`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-new-packages-brand-new-waiting-on-human` | `waitingOnHuman` | one Release: `NewPackages` sends `brandNew`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-merge-version-not-merged-waiting-on-human` | `waitingOnHuman` | one Release: `Merge` sends `versionNotMerged`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-watch-no-trust-waiting-on-human` | `waitingOnHuman` | one Release: `Watch` sends `noTrust`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-confirm-not-served-waiting-on-human` | `waitingOnHuman` | one Release: `Confirm` sends `notServed`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-find-stopped-find-stopped-waiting-on-human` | `waitingOnHuman` | one Release: `FindStopped` sends `findStopped`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-merge-stopped-merge-stopped-waiting-on-human` | `waitingOnHuman` | one Release: `MergeStopped` sends `mergeStopped`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-watch-stopped-watch-stopped-waiting-on-human` | `waitingOnHuman` | one Release: `WatchStopped` sends `watchStopped`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-rerun-stopped-rerun-stopped-waiting-on-human` | `waitingOnHuman` | one Release: `RerunStopped` sends `rerunStopped`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-confirm-stopped-confirm-stopped-waiting-on-human` | `waitingOnHuman` | one Release: `ConfirmStopped` sends `confirmStopped`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-ask-human-stopped-ask-human-stopped-waiting-on-human` | `waitingOnHuman` | one Release: `AskHumanStopped` sends `askHumanStopped`, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-find-revise-waiting-on-human` | `waitingOnHuman` | one Release: the check sends `Find`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |
| `release-ask-human-revise-waiting-on-human` | `waitingOnHuman` | one Release: the check sends `AskHuman`'s malformed answer back once, on the route of `all-resolved`; there `Settle` sends `waitingOnHuman` |

Notes:
- no writer of failed.md before it is read
- no writer of waiting.md before it is read
- path any-waiting-none dropped: not realizable by the generated data (AnyWaiting sends some, not none)
- path hold-failed-stopped dropped: not realizable by the generated data (AnyFailed sends noneFailed, not someFailed)
- path hold-failed-revised dropped: not realizable by the generated data (AnyFailed sends noneFailed, not someFailed)
- path note-revised dropped: not realizable by the generated data (AnyWaiting sends some, not none)
- path hold-failed-failed dropped: not realizable by the generated data (AnyFailed sends noneFailed, not someFailed)
- path any-failed-some-failed-all-resolved dropped: not realizable by the generated data (AnyFailed sends noneFailed, not someFailed)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-no-branch-given-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranchGiven)
- path lane-ask-branch-no-branch-given-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranchGiven)
- path lane-guide-human-needed-twice dropped: not realizable by the generated data (Lanes: Lane never sends Guide:humanNeeded)
- path lane-guide-human-needed-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Guide:humanNeeded)
- path lane-land-not-merged-twice dropped: not realizable by the generated data (Lanes: Lane never sends Land:notMerged)
- path lane-land-not-merged-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends Land:notMerged)
- path lane-ask-branch-late-branch-unanswered-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranchLate:branchUnanswered)
- path lane-ask-branch-late-branch-unanswered-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranchLate:branchUnanswered)
- path lane-work-stopped-work-stopped-twice dropped: not realizable by the generated data (Lanes: Lane never sends WorkStopped:workStopped)
- path lane-work-stopped-work-stopped-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends WorkStopped:workStopped)
- path lane-guide-stopped-guide-stopped-twice dropped: not realizable by the generated data (Lanes: Lane never sends GuideStopped:guideStopped)
- path lane-guide-stopped-guide-stopped-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends GuideStopped:guideStopped)
- path lane-gate-pr-child-failed-gate-pr-child-failed-twice dropped: not realizable by the generated data (Lanes: Lane never sends GatePrChildFailed:gatePrChildFailed)
- path lane-gate-pr-child-failed-gate-pr-child-failed-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends GatePrChildFailed:gatePrChildFailed)
- path lane-land-stopped-land-stopped-twice dropped: not realizable by the generated data (Lanes: Lane never sends LandStopped:landStopped)
- path lane-land-stopped-land-stopped-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends LandStopped:landStopped)
- path lane-take-next-no-branch-left dropped: not realizable by the generated data (Lanes: Lane never sends TakeNext:noBranchLeft)
- path lane-take-next-no-branch-left-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends TakeNext:noBranchLeft)
- path lane-take-next-branch-blocked dropped: not realizable by the generated data (Lanes: Lane never sends TakeNext:branchBlocked)
- path lane-take-next-branch-blocked-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends TakeNext:branchBlocked)
- path lane-ask-branch-branch-given dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-no-branch-given dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranchGiven)
- path lane-ask-branch-no-branch-given-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranchGiven)
- path lane-ask-branch-deadline-passed-late dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:deadlinePassed)
- path lane-ask-branch-deadline-passed-late-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:deadlinePassed)
- path lane-ask-branch-late-branch-unanswered dropped: not realizable by the generated data (Lanes: Lane never sends AskBranchLate:branchUnanswered)
- path lane-ask-branch-late-branch-unanswered-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranchLate:branchUnanswered)
- path lane-gate-pr-child-failed-gate-pr-child-failed dropped: not realizable by the generated data (Lanes: Lane never sends GatePrChildFailed:gatePrChildFailed)
- path lane-gate-pr-child-failed-gate-pr-child-failed-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends GatePrChildFailed:gatePrChildFailed)
- path layers-held-issues-child-failed-held-issues-child-failed-twice dropped: not realizable by the generated data (Releases: Layers never sends HeldIssuesChildFailed:heldIssuesChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged))
- path layers-release-layer-child-failed-release-layer-child-failed-twice dropped: not realizable by the generated data (Releases: Layers never sends ReleaseLayerChildFailed:releaseLayerChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged))
- path layers-held-issues-child-failed-held-issues-child-failed dropped: not realizable by the generated data (Releases: Layers never sends HeldIssuesChildFailed:heldIssuesChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged))
- path layers-release-layer-child-failed-release-layer-child-failed dropped: not realizable by the generated data (Releases: Layers never sends ReleaseLayerChildFailed:releaseLayerChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues Lane does not reach allMerged))
- path release-rerun-rerun-twice dropped: not realizable by the generated data (Releases: Layers never sends Rerun:rerun (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues:heldWaiting > ReleaseLayer Release never sends Rerun:rerun))
- path release-ask-human-asked dropped: not realizable by the generated data (Settle sends waitingOnHuman, not allResolved)
- path release-gate-version-child-failed-gate-version-child-failed dropped: not realizable by the generated data (Releases: Layers never sends GateVersionChildFailed:gateVersionChildFailed (OrderLayers:layersOrdered > NextLayer:layerTaken > HeldIssues:heldMerged > ReleaseLayer:layerReleased > NextLayer:layerTaken > HeldIssues:heldWaiting > ReleaseLayer Release never sends GateVersionChildFailed:gateVersionChildFailed))

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | A library repository and an application that depends on it both have issues. All lanes start at once, but lower layers must merge and release first. The application's pull request passes the gate while the library is not yet released. Does it merge or wait? | Accept the default. Merge at once if the issue does not need the library's unreleased change, and wait if it does. Hold the application's version pull request until the lower repositories in this run have released or stopped on a human. The text orders repositories by layer 'so lower layers merge and release first'. Holding only the dependent merges is practice that lets all lanes run at once. If docs/process/README.md sets a stricter landing order, it wins. | fact | Collect (needs), Lane.TakeNext, Layers.NextLayer, HeldIssues and ReleaseLayer |
| `i2` | The library's release stops on the human (say, a first publish), and an application issue needs that release. What happens to the application issue? | Accept the default. The issue that needs the release ends as Waiting on human, naming the library release and the human's exact steps: 'Each one ends merged and closed, or waiting on human with the exact steps the human must take.' Issues that do not need it carry on. If the blocked issue already has an open pull request, the branch rule applies: the lane stops and you ask for another branch name before it continues. | fact | Lane.TakeNext.releaseMissing, Lane.MarkWaiting; branchBlocked for an open pull request |
| `i3` | A pull request is left open after three passes, two issues remain in that lane, and you ask the human for another branch name. No answer comes while the other lanes finish. Does the run stay open, or end? | Accept the default. Ask as soon as the lane stops and let the other lanes finish. If there is still no answer, mark the remaining issues Waiting on human (branch name needed), hand off and end. An answer that arrives while the run is open resumes the lane. This fits the two permitted end states and never restarts the branch over an open pull request. | assume | Lane.AskBranch with its deadline, Lane.TakeNext.noBranchLeft; the time limit is in departures |
| `i4` | A lane merged three issues, then stopped with its fourth pull request open on a human. Are the three merged issues still released in this run? | Yes. Release what has merged, after the gate on the version pull request, and leave the open pull request out. Merged work should reach users, and nothing in the text ties the release to every issue in the lane succeeding. The exceptions in step 5 still apply, such as a first publish. | assume | Layers.ReleaseLayer runs for every repository after its lanes; Release.Find leaves the open pull request out |
| `i5` | A lane cannot bring an issue to a green pull request: the fix does not work, the issue is unclear, or CI keeps failing for a real reason. What happens to that issue and to the rest of the lane? | Accept the default: send the lane guidance once, then mark the issue Waiting on human with what was found and the exact next step. With no pull request open, the lane continues. With one open, it stops, as for any open pull request. A later issue that builds on the failed one is also Waiting on human. A CI flake is not a real failure: re-run the failed jobs and file the flake, as the text says. | assume | Lane.Work.stuck, Lane.Guide, the loop guided, Lane.TakeNext.baseWaiting |
| `i6` | The reviewer finds a high, non-critical problem and the lane fixes it. Does anyone check that fix before the merge? | Accept the default. The text says 'The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human', so a high, non-critical fix gets no new review pass. CI must be green on the new head, the record is posted, and the merge uses that head as expectedHeadSha. As practice, glance at the fix diff to confirm it matches the finding. If docs/process/merging.md asks for more, it wins. | fact | Gate.FixKind and Gate.Glance; Gate.Fix.fixed asks for green CI; Lane.Land merges at the new head |
| `i7` | Besides a critical finding still open after three passes, when do you decide Waiting on human for a pull request? | Decide Waiting on human when the pull request cannot safely merge without something the session cannot do or decide: a credential or permission, an owner's product or risk decision, a manual step such as a first publish (step 5.3), or a gate-blocking finding the lane cannot fix. A critical finding still open after three passes also counts, as the text says. Other findings are fixed in the pull request, or filed as new issues if out of scope. | assume | Gate.Judge.humanNeeded, Gate.Fix.notFixed, the loop passes |
| `i8` | The version pull request is merged, but the publish job fails for a reason other than a 404, or it is green and `npm view` still does not show the new versions. What then? | Accept the default. If the job failed, re-run the failed job once. If it was green, poll npm view for a bounded time (about 10 to 15 minutes, a practical allowance for registry propagation). If the versions are still missing, the release ends as Waiting on human with the evidence and steps, and merged issues stay closed. The two 404 cases follow step 5 instead. | assume | Release.Rerun with the loop reruns, Release.Confirm.notServed; noTrust and NewPackages for the 404 cases |
| `i9` | A lane or reviewer finds an out-of-scope problem and files it as a new issue in a repository this run is working on. Does this run resolve it too? | No. The text says such problems 'become new issues in the project's own tracker' and 'never ride along in an unrelated pull request', and the hand-off lists 'every issue filed along the way'. The run keeps to the issues collected in step 1. A cheap fail-open finding on the change under review is not out of scope and rides along, as step 4 says. | fact | Lane.Work and Gate.Judge file and return filedNow; the reports list it; no step adds an issue to a lane |
| `i10` | You name five issues, and every one is closed, claimed by someone else or a duplicate. How does the run end? | Accept the default. No lane starts, and the human gets each issue with the reason it was set aside ('or is set aside with a stated reason'). An issue set aside for a live claim is not picked up again in this run. If there is a root ticket, a short Progress comment there records the same, as practice. No handoff note is needed. | fact | FollowUp.Collect.noneToWork, TellNothing, the end nothingToDo; lostClaims are never retried |
| `child-failure:FollowUp/Lanes.next.childFailed` | when one Lane child fails, what happens to the others and to FollowUp? Today the whole run fails | The other lanes keep running and FollowUp does not fail. The failed lane's repository stops: its unfinished issues (and any open pull request) are listed as Waiting on human in the hand-off, with the failure and what is left to do. Merged work stays merged. Issues elsewhere that depend on the unfinished work are held the same way. This is practice; the nearest text is that a blocked lane 'stops for that repository and hands back'. | fact | FollowUp.Lanes.childFailed goes on to Releases; ListFailed and HoldFailed put its unfinished issues in waiting.md; Layers starts no lane or release for that repository, and Lane.TakeNext.releaseMissing holds what needs it |
| `child-failure:FollowUp/Releases.next.childFailed` | when one Layers child fails, what happens to the others and to FollowUp? Today the whole run fails | Do not fail the whole run. Finish the work that does not depend on the failed part, hold the lanes and releases that do, record them and the failure as Waiting on human, and always go on to the hand-off (step 6). The text wants every issue 'merged and closed, or waiting on human', and for a failed publish 'the job holds back that package's dependents too'. | assume | FollowUp.Releases.childFailed goes on to HandOff; ListFailed, HoldFailed and Gather |
| `child-failure:Layers/HeldIssues.next.childFailed` | when one Lane child fails, what happens to the others and to Layers? Today the whole run fails | The other lanes in the layer run to completion and Layers carries on. The failed lane's unfinished issues become Waiting on human. Higher-layer work that needs that repository's change or release is held as Waiting on human too; independent work proceeds. This is practice: lower layers 'merge and release first' for the sake of their dependents, which gives no reason to block unrelated repositories. | fact | Layers.HeldIssues.childFailed goes on to ReleaseLayer, which leaves that repository out; Lane.TakeNext.releaseMissing; failures/<group>.md |
| `child-failure:Layers/ReleaseLayer.next.childFailed` | when one Release child fails, what happens to the others and to Layers? Today the whole run fails | The other releases in the layer complete and Layers does not fail. The failed release is recorded as Waiting on human, saying how far it got (version pull request open or merged, publish job, npm view result). Work that depends on its new versions is held; the rest proceeds. Do not blindly repeat the merge or publish. This is practice, consistent with the text's publish 404 case, where 'the job holds back that package's dependents too'. | fact | Layers.ReleaseLayer.childFailed goes on to NextLayer; FollowUp.HoldFailed reads back how far it got and repeats nothing; Lane.TakeNext.releaseMissing |
| `child-failure:Lane/GatePr.next.childFailed` | when one Gate child fails, what happens to the others and to Lane? Today the whole run fails | Never merge without a completed gate. Leave the pull request open, mark its issue Waiting on human with the reason, and have that repository's lane stop and hand back; other lanes are unaffected. Trying one new fresh reviewer first is reasonable but not required. Text: 'A pull request left open blocks the branch... The lane then stops for that repository and hands back.' | fact | Lane.GatePr.childFailed goes to MarkWaiting; the open pull request blocks the branch (TakeNext.branchBlocked) |
| `loop-exhausted:Gate.loops.glances.exhausted` | after 1 rounds of Glance:mismatch, the model sends stillMismatch to PublishHold; the source does not say: is that right? | Yes. If the fix still does not match the verdict after one send-back, do not merge: leave the pull request open with Waiting on human on its issue, stating the mismatch. The text does not mention this one-retry limit; I accept it because it is bounded and fails closed. | assume | The loop glances of Gate, its exhausted event to PublishHold with the mismatch |
| `child-failure:Release/GateVersion.next.childFailed` | when one Gate child fails, what happens to the others and to Release? Today the whole run fails | Do not merge the version pull request. Leave it open, comment Waiting on human with the reason and the remaining release steps, and end that repository's release without failing the others. Its new versions are not published, so work depending on them is held. This is practice: the text says 'Run the gate on it like any other pull request', and an ungated pull request is not merged. | fact | Release.GateVersion.childFailed goes to AskHuman and PublishStopped; the end releaseWaiting |

## Outside systems and their fakes

- github: The repositories' trackers, pull requests and CI, reached with gh. Fake: a git repository in `fixtures/work/repos/lib`, `fixtures/work/repos/app`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- npm: The npm registry. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- No second check that two repositories read alike when HeldIssues starts its children.: FollowUp.Collect makes the list and refuses two lanes whose repository names give the same slug; Layers gets that list unchanged. (source: "Group the issues by repository")
- No second check that two repositories read alike when ReleaseLayer starts its children.: FollowUp.Collect makes the list and refuses two lanes whose repository names give the same slug; Layers gets that list unchanged. (source: "Group the issues by repository")
- The human has four hours to give another branch name, instead of until the other lanes finish.: A lane cannot see when the other lanes are done; a time limit keeps an unanswered question from holding the run open. (source: "Ask the human for another branch name before starting the rest of that lane")
- Lanes are not split into batches of seven.: Every issue is worked by an agent call of its own, so no context ever holds more than one issue; the release is a process of its own after the lanes. (source: "Split a lane of more than about seven issues into sequential batches")
- When an owner's document (docs/process/README.md, merging.md) is stricter than this model, the agent follows it within its step.: The documents are not part of the source; the briefs tell the agents to read them and let them win. (source: "Read those four before step 1")
- No change for the path that stopped at FollowUp/Lanes instead of ending waitingOnHuman.: The run was cut off inside FollowUp/Lanes, while the lanes ran, waiting for no answer or timer. This one may have been past Guide. Guide may send guidanceGiven twice, once for each of the lane's two issues: TakeNext sets the count guided back to 0 for each issue, and a second stuck on one issue goes to MarkWaiting. So the model gives the route an end. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped before the run had entered its first step instead of ending waitingOnHuman.: The run was cut off before the run had entered its first step, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what Guide sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped at root.2 Lane/Brief;root.1 Lane/TakeNext;FollowUp/Lanes instead of ending waitingOnHuman.: The run was cut off at root.2 Lane/Brief;root.1 Lane/TakeNext;FollowUp/Lanes, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what AskHuman sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped before the run had entered its first step instead of ending waitingOnHuman.: The run was cut off before the run had entered its first step, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what AskHumanStopped sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped at FollowUp/Collect instead of ending allResolved.: The run was cut off at FollowUp/Collect, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what Confirm sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped before the run had entered its first step instead of ending waitingOnHuman.: The run was cut off before the run had entered its first step, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what Find sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped before the run had entered its first step instead of ending waitingOnHuman.: The run was cut off before the run had entered its first step, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what FindStopped sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped at root.2 Lane/undefined;root.1 Lane/Brief;FollowUp/Lanes instead of ending waitingOnHuman.: The run was cut off at root.2 Lane/undefined;root.1 Lane/Brief;FollowUp/Lanes, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what MergeStopped sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped before the run had entered its first step instead of ending waitingOnHuman.: The run was cut off before the run had entered its first step, waiting for no answer or timer. That is on the stretch it shares with the route it was made from, before the run's result can depend on what Merge sends, and the steps there (agents, writes, spawns) all route their events. The nine findings stop at unrelated places, which points to runs cut short by a time limit on a loaded machine (load 16.8 on 4 cores when read). This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone; if it stops at the same place, the finding stands.
- No change for the path that stopped at FollowUp/Collect instead of ending waitingOnHuman.: The run was cut off at FollowUp/Collect, before any lane had started, so before the part this path tests. Every path that starts lanes passes the same first steps. The round before did not report this path, and only departures were added to the model since, no step or rule. That points to runs cut short by a time limit on a loaded machine (load 19.3 on 4 cores when read), not to the model. This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone, or with fewer at once; if it stops at the same place, the finding stands.
- No change for the path that stopped at FollowUp/Prepare/Claim instead of ending waitingOnHuman.: The run was cut off at FollowUp/Prepare/Claim, before any lane had started, so before the part this path tests. Every path that starts lanes passes the same first steps. The round before did not report this path, and only departures were added to the model since, no step or rule. That points to runs cut short by a time limit on a loaded machine (load 19.3 on 4 cores when read), not to the model. This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone, or with fewer at once; if it stops at the same place, the finding stands.
- No change for the path that stopped before the run had entered its first step instead of ending waitingOnHuman.: The run was cut off before the run had entered its first step, before any lane had started, so before the part this path tests. Every path that starts lanes passes the same first steps. The round before did not report this path, and only departures were added to the model since, no step or rule. That points to runs cut short by a time limit on a loaded machine (load 19.3 on 4 cores when read), not to the model. This is inferred, not reproduced: the paths cannot be run from here. Run this path again alone, or with fewer at once; if it stops at the same place, the finding stands.

## Assumptions and ambiguities

- An issue whose merge is refused, because the head moved or CI turned red, waits on the human.: The source asks for expectedHeadSha but not what follows a refusal; the pull request stays open, as any other one held. (source: "merges with `expectedHeadSha`")
- Without a root ticket there is no checkpoint, note or label; the report carries all of it.: The source hands off on the root ticket; a plain list of references has none. (source: "or a list of `owner/repo#n` references")

## Out of scope

- The run does not name the Agent tool a lane lacks.: It is why the gate is run by the session; the gate is a process of its own here. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `FollowUp/Collect` | session | normal | high | `collected`, `noneToWork` |
| `FollowUp/Claim` | session | small | low | `issuesClaimed` |
| `FollowUp/Attach` | session | normal | high | `prepared` |
| `FollowUp/HoldFailed` | session | normal | high | `failuresHeld` |
| `FollowUp/Checkpoint` | session | normal | high | `checkpointed`, `noRootTicket` |
| `FollowUp/Note` | session | normal | high | `notNeeded`, `noteLinked` |
| `FollowUp/Label` | session | small | low | `marked` |
| `FollowUp/RecordAside` | session | small | low | `recorded`, `noTicket` |
| `Lane/Work` | lane | big | high | `handedBack`, `stuck` |
| `Lane/Guide` | session | normal | high | `guidanceGiven`, `humanNeeded` |
| `Lane/Land` | lane | small | low | `merged`, `notMerged` |
| `Lane/MarkWaiting` | session | normal | high | `marked` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | normal | high | `clean`, `fixAsked`, `criticalAsked`, `humanNeeded` |
| `Gate/Fix` | lane | big | high | `fixed`, `notFixed` |
| `Gate/Glance` | session | small | low | `matches`, `mismatch` |
| `Release/Find` | lane | small | low | `found`, `none`, `notReady` |
| `Release/Merge` | session | normal | high | `versionMerged`, `versionNotMerged` |
| `Release/Watch` | session | normal | high | `jobGreen`, `noTrust`, `jobFailed` |
| `Release/Rerun` | session | small | low | `rerun` |
| `Release/Confirm` | session | small | low | `confirmed`, `notServed` |
| `Release/AskHuman` | session | normal | high | `asked` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 7026 lines of JSON; 5 process(es), 85 leaves (22 agent), 96 states with composites;
- library: 152 generated files, 68413 lines; 78 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  actor role_human as human
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  participant Layers as Layers
  participant Release as Release
  participant Release_agent as Release agent
  FollowUp->>FollowUp_agent: Collect (request, workspace)
  FollowUp_agent-->>FollowUp: Collect_rounds, asideFound, lanes, lostClaims, refs, rootTicket, setAside, ticketFound
  Note over FollowUp: Prepare
  FollowUp->>FollowUp_agent: Claim (lanes, workspace)
  FollowUp_agent-->>FollowUp: Claim_rounds, claimed, lostClaims, lostFound
  FollowUp->>FollowUp_agent: Attach (claimed, lanes, workspace)
  FollowUp_agent-->>FollowUp: Attach_rounds, repos
  Note over FollowUp: again: Claim —failed→ ClaimStopped
  Note over FollowUp: again: Attach —failed→ AttachStopped
  loop each item of vars.lanes
    FollowUp->>+Lane: Lanes spawns Lane (repo, checkout, startBranch, issues, round, released, blockedBranches, waitingBefore, deferred, workspace)
      Lane->>Lane_agent: MarkWaiting (gate.md, branch, issueNote, issueRef, openBranches, pr, repo, results, stuckNote, waitingWhy)
      Lane_agent-->>Lane: MarkWaiting_rounds, commentUrl, openBranches, results
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Note over Lane: Resolve
      Lane->>Lane_agent: Work (brief.md, branch, branchNote, checkout, filed, guidance, guided, issueNote, issueRef, repo, stuckNote, workspace)
      Lane_agent-->>Lane: Work_rounds, acceptedPr, acceptedStuckNote, checks, filed, filedNow, guided, head, pr, stuckNote, waitingWhy
      loop each item of [vars.pr]
        Lane->>+Gate: GatePr spawns Gate (repo, pr, head, ticket, risk, checkout, workspace)
          Note over Gate: Passes
          Gate->>Gate_agent: Review (findings.md, verdict.md, head, newHead, pr, repo, reviewedHead, risk, ticket, workspace)
          Gate_agent-->>Gate: findings.md, Review_rounds, reviewedHead
          Gate->>Gate_agent: Judge (findings.md, verdict.md, filed, passes, pr, repo, ticket, workspace)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, filed, filedNow, findings, holdWhy, humanSteps, passes
          Gate->>Gate_agent: Fix (verdict.md, checkout, findings, glanceNote, head, newHead, pr, repo, workspace)
          Gate_agent-->>Gate: Fix_rounds, acceptedNewHead, checks, fixed, holdWhy, humanSteps, newHead
          Gate->>Gate_agent: Glance (verdict.md, findings, glances, newHead, pr, repo)
          Gate_agent-->>Gate: Glance_rounds, glanceNote, glances, holdWhy
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —criticalAsked→ Fix
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: Fix —failed→ FixStopped
          Note over Gate: again: FixKind —critical→ Review
          Note over Gate: again: Glance —mismatch→ Fix
          Note over Gate: again: Glance —failed→ GlanceStopped
          Gate->>Shared: PublishPass writes gates/*-*.md
          Gate->>Shared: PublishHold writes gates/*-*.md
          Note over Gate: again: Passes —humanNeeded→ PublishHold
          Note over Gate: again: Passes —notFixed→ PublishHold
          Note over Gate: again: Passes —matches→ PublishPass
          Note over Gate: again: Passes —stillMismatch→ PublishHold
          Note over Gate: again: Passes —reviewStopped→ PublishHold
          Note over Gate: again: Passes —judgeStopped→ PublishHold
          Note over Gate: again: Passes —fixStopped→ PublishHold
          Note over Gate: again: Passes —glanceStopped→ PublishHold
        Gate-->>-Lane: passed | held (GatePr joins)
      end
      Lane->>Lane_agent: Guide (issueNote, issueRef, pr, repo, stuckNote, workspace)
      Lane_agent-->>Lane: Guide_rounds, guidance, humanSteps, waitingWhy
      Shared-->>Lane: TakePass reads gates/*-*.md
      Shared-->>Lane: TakeHold reads gates/*-*.md
      Lane->>Lane_agent: Land (gate.md, checkout, issueNote, issueRef, pr, repo, results)
      Lane_agent-->>Lane: Land_rounds, humanSteps, issueState, mergeState, recordUrl, results, waitingWhy
      Note over Lane: again: Work —failed→ WorkStopped
      Note over Lane: again: Guide —guidanceGiven→ Work
      Note over Lane: again: Guide —failed→ GuideStopped
      Note over Lane: again: Land —failed→ LandStopped
      Lane->>Shared: PublishWaiting writes lanes/*-*.md
      Lane->>Shared: PublishWaiting writes waiting/*-*.md
      Lane->>Shared: PublishWaiting writes branches/*.txt
      Lane->>Shared: PublishWaiting writes open/*.txt
      Lane->>Shared: PublishWaiting writes stuck/*.txt
      Lane->>Shared: PublishMerged writes lanes/*-*.md
      Lane->>Shared: PublishMerged writes waiting/*-*.md
      Lane->>Shared: PublishMerged writes branches/*.txt
      Lane->>Shared: PublishMerged writes open/*.txt
      Lane->>Shared: PublishMerged writes stuck/*.txt
      Note over Lane: again: TakeNext —baseWaiting→ MarkWaiting
      Note over Lane: again: TakeNext —noBranchLeft→ MarkWaiting
      Note over Lane: again: MarkWaiting —marked→ TakeNext
      Note over Lane: again: MarkWaiting —failed→ MarkWaitingStopped
      Note over Lane: again: AskBranch —branchGiven→ TakeNext
      Note over Lane: again: AskBranch —noBranchGiven→ TakeNext
      Note over Lane: again: Resolve —stuckAgain→ MarkWaiting
      Note over Lane: again: Resolve —humanNeeded→ MarkWaiting
      Note over Lane: again: Resolve —holdTaken→ MarkWaiting
      Note over Lane: again: Resolve —merged→ TakeNext
      Note over Lane: again: Resolve —notMerged→ MarkWaiting
      Note over Lane: again: Resolve —workStopped→ MarkWaiting
      Note over Lane: again: Resolve —guideStopped→ MarkWaiting
      Note over Lane: again: Resolve —gatePrChildFailed→ MarkWaiting
      Note over Lane: again: Resolve —landStopped→ MarkWaiting
      Note over Lane: again: MarkWaitingStopped —markWaitingStopped→ TakeNext
      Note over Lane: again: AskBranchLate —branchUnanswered→ TakeNext
    Lane-->>-FollowUp: allMerged | someWaiting (Lanes joins)
  end
  FollowUp->>FollowUp_agent: RecordAside (nothing.md, rootTicket)
  FollowUp_agent-->>FollowUp: RecordAside_rounds, commentUrl
  loop each item of ["layers"]
    FollowUp->>+Layers: Releases spawns Layers (lanes, repos, lostClaims, workspace, group)
      Shared-->>Layers: HeldIssues reads branches/*.txt
      Shared-->>Layers: HeldIssues reads lanes/*-first.md
      Shared-->>Layers: HeldIssues reads open/*.txt
      Shared-->>Layers: HeldIssues reads releases/*.md
      Shared-->>Layers: HeldIssues reads stuck/*.txt
      loop each item of params.lanes.filter(l, l.layer == vars.layerNow && l.issues.exists(i, i.needs != "") && ("lanes/" + slug(l.repo) + "-first.md") in shared)
        Layers->>+Lane: HeldIssues spawns Lane (repo, checkout, startBranch, issues, round, released, blockedBranches, waitingBefore, deferred, workspace)
          Lane->>Lane_agent: MarkWaiting (gate.md, branch, issueNote, issueRef, openBranches, pr, repo, results, stuckNote, waitingWhy)
          Lane_agent-->>Lane: MarkWaiting_rounds, commentUrl, openBranches, results
          Lane->>role_human: AskBranch: asks askBranch
          role_human-->>Lane: answers askBranch
          Note over Lane: Resolve
          Lane->>Lane_agent: Work (brief.md, branch, branchNote, checkout, filed, guidance, guided, issueNote, issueRef, repo, stuckNote, workspace)
          Lane_agent-->>Lane: Work_rounds, acceptedPr, acceptedStuckNote, checks, filed, filedNow, guided, head, pr, stuckNote, waitingWhy
          loop each item of [vars.pr]
            Lane->>+Gate: GatePr spawns Gate (repo, pr, head, ticket, risk, checkout, workspace)
              Note over Gate: Passes
              Gate->>Gate_agent: Review (findings.md, verdict.md, head, newHead, pr, repo, reviewedHead, risk, ticket, workspace)
              Gate_agent-->>Gate: findings.md, Review_rounds, reviewedHead
              Gate->>Gate_agent: Judge (findings.md, verdict.md, filed, passes, pr, repo, ticket, workspace)
              Gate_agent-->>Gate: verdict.md, Judge_rounds, filed, filedNow, findings, holdWhy, humanSteps, passes
              Gate->>Gate_agent: Fix (verdict.md, checkout, findings, glanceNote, head, newHead, pr, repo, workspace)
              Gate_agent-->>Gate: Fix_rounds, acceptedNewHead, checks, fixed, holdWhy, humanSteps, newHead
              Gate->>Gate_agent: Glance (verdict.md, findings, glances, newHead, pr, repo)
              Gate_agent-->>Gate: Glance_rounds, glanceNote, glances, holdWhy
              Note over Gate: again: Review —failed→ ReviewStopped
              Note over Gate: again: Judge —criticalAsked→ Fix
              Note over Gate: again: Judge —failed→ JudgeStopped
              Note over Gate: again: Fix —failed→ FixStopped
              Note over Gate: again: FixKind —critical→ Review
              Note over Gate: again: Glance —mismatch→ Fix
              Note over Gate: again: Glance —failed→ GlanceStopped
              Gate->>Shared: PublishPass writes gates/*-*.md
              Gate->>Shared: PublishHold writes gates/*-*.md
              Note over Gate: again: Passes —humanNeeded→ PublishHold
              Note over Gate: again: Passes —notFixed→ PublishHold
              Note over Gate: again: Passes —matches→ PublishPass
              Note over Gate: again: Passes —stillMismatch→ PublishHold
              Note over Gate: again: Passes —reviewStopped→ PublishHold
              Note over Gate: again: Passes —judgeStopped→ PublishHold
              Note over Gate: again: Passes —fixStopped→ PublishHold
              Note over Gate: again: Passes —glanceStopped→ PublishHold
            Gate-->>-Lane: passed | held (GatePr joins)
          end
          Lane->>Lane_agent: Guide (issueNote, issueRef, pr, repo, stuckNote, workspace)
          Lane_agent-->>Lane: Guide_rounds, guidance, humanSteps, waitingWhy
          Shared-->>Lane: TakePass reads gates/*-*.md
          Shared-->>Lane: TakeHold reads gates/*-*.md
          Lane->>Lane_agent: Land (gate.md, checkout, issueNote, issueRef, pr, repo, results)
          Lane_agent-->>Lane: Land_rounds, humanSteps, issueState, mergeState, recordUrl, results, waitingWhy
          Note over Lane: again: Work —failed→ WorkStopped
          Note over Lane: again: Guide —guidanceGiven→ Work
          Note over Lane: again: Guide —failed→ GuideStopped
          Note over Lane: again: Land —failed→ LandStopped
          Lane->>Shared: PublishWaiting writes lanes/*-*.md
          Lane->>Shared: PublishWaiting writes waiting/*-*.md
          Lane->>Shared: PublishWaiting writes branches/*.txt
          Lane->>Shared: PublishWaiting writes open/*.txt
          Lane->>Shared: PublishWaiting writes stuck/*.txt
          Lane->>Shared: PublishMerged writes lanes/*-*.md
          Lane->>Shared: PublishMerged writes waiting/*-*.md
          Lane->>Shared: PublishMerged writes branches/*.txt
          Lane->>Shared: PublishMerged writes open/*.txt
          Lane->>Shared: PublishMerged writes stuck/*.txt
          Note over Lane: again: TakeNext —baseWaiting→ MarkWaiting
          Note over Lane: again: TakeNext —noBranchLeft→ MarkWaiting
          Note over Lane: again: MarkWaiting —marked→ TakeNext
          Note over Lane: again: MarkWaiting —failed→ MarkWaitingStopped
          Note over Lane: again: AskBranch —branchGiven→ TakeNext
          Note over Lane: again: AskBranch —noBranchGiven→ TakeNext
          Note over Lane: again: Resolve —stuckAgain→ MarkWaiting
          Note over Lane: again: Resolve —humanNeeded→ MarkWaiting
          Note over Lane: again: Resolve —holdTaken→ MarkWaiting
          Note over Lane: again: Resolve —merged→ TakeNext
          Note over Lane: again: Resolve —notMerged→ MarkWaiting
          Note over Lane: again: Resolve —workStopped→ MarkWaiting
          Note over Lane: again: Resolve —guideStopped→ MarkWaiting
          Note over Lane: again: Resolve —gatePrChildFailed→ MarkWaiting
          Note over Lane: again: Resolve —landStopped→ MarkWaiting
          Note over Lane: again: MarkWaitingStopped —markWaitingStopped→ TakeNext
          Note over Lane: again: AskBranchLate —branchUnanswered→ TakeNext
        Lane-->>-Layers: allMerged | someWaiting (HeldIssues joins)
      end
      Layers->>Shared: ReportLayers writes failures/*.md
      Shared-->>Layers: ReleaseLayer reads lanes/*-first.md
      Shared-->>Layers: ReleaseLayer reads lanes/*-held.md
      loop each item of params.lanes.filter(l, l.layer == vars.layerNow && ("lanes/" + slug(l.repo) + "-first.md") in shared && (!l.issues.exists(i, i.needs != "") || ("lanes/" + slug(l.repo) + "-held.md") in shared))
        Layers->>+Release: ReleaseLayer spawns Release (repo, checkout, release, workspace)
          Release->>Release_agent: Find (checkout, release, repo)
          Release_agent-->>Release: Find_rounds, checks, head, neverServed, newPackages, pr, stopNote, versions
          loop each item of [vars.pr]
            Release->>+Gate: GateVersion spawns Gate (repo, pr, head, ticket, risk, checkout, workspace)
              Note over Gate: Passes
              Gate->>Gate_agent: Review (findings.md, verdict.md, head, newHead, pr, repo, reviewedHead, risk, ticket, workspace)
              Gate_agent-->>Gate: findings.md, Review_rounds, reviewedHead
              Gate->>Gate_agent: Judge (findings.md, verdict.md, filed, passes, pr, repo, ticket, workspace)
              Gate_agent-->>Gate: verdict.md, Judge_rounds, filed, filedNow, findings, holdWhy, humanSteps, passes
              Gate->>Gate_agent: Fix (verdict.md, checkout, findings, glanceNote, head, newHead, pr, repo, workspace)
              Gate_agent-->>Gate: Fix_rounds, acceptedNewHead, checks, fixed, holdWhy, humanSteps, newHead
              Gate->>Gate_agent: Glance (verdict.md, findings, glances, newHead, pr, repo)
              Gate_agent-->>Gate: Glance_rounds, glanceNote, glances, holdWhy
              Note over Gate: again: Review —failed→ ReviewStopped
              Note over Gate: again: Judge —criticalAsked→ Fix
              Note over Gate: again: Judge —failed→ JudgeStopped
              Note over Gate: again: Fix —failed→ FixStopped
              Note over Gate: again: FixKind —critical→ Review
              Note over Gate: again: Glance —mismatch→ Fix
              Note over Gate: again: Glance —failed→ GlanceStopped
              Gate->>Shared: PublishPass writes gates/*-*.md
              Gate->>Shared: PublishHold writes gates/*-*.md
              Note over Gate: again: Passes —humanNeeded→ PublishHold
              Note over Gate: again: Passes —notFixed→ PublishHold
              Note over Gate: again: Passes —matches→ PublishPass
              Note over Gate: again: Passes —stillMismatch→ PublishHold
              Note over Gate: again: Passes —reviewStopped→ PublishHold
              Note over Gate: again: Passes —judgeStopped→ PublishHold
              Note over Gate: again: Passes —fixStopped→ PublishHold
              Note over Gate: again: Passes —glanceStopped→ PublishHold
            Gate-->>-Release: passed | held (GateVersion joins)
          end
          Release->>Shared: PublishNone writes releases/*.md
          Release->>Release_agent: AskHuman (gate.md, checkout, pr, release, repo, stopNote)
          Release_agent-->>Release: AskHuman_rounds, commentUrl
          Shared-->>Release: TakePass reads gates/*-*.md
          Shared-->>Release: TakeHold reads gates/*-*.md
          Release->>Shared: PublishStopped writes releases/*.md
          Release->>Shared: PublishStopped writes release-waiting/*.md
          Note over Release: Publish
          Release->>Release_agent: Merge (gate.md, pr, repo)
          Release_agent-->>Release: Merge_rounds, humanSteps, mergeCommit, mergeState, stopNote
          Release->>Release_agent: Watch (jobUrl, mergeCommit, repo, reruns)
          Release_agent-->>Release: Watch_rounds, humanSteps, jobNote, jobState, jobUrl, reruns, stopNote
          Release->>Release_agent: Confirm (jobUrl, repo, versions)
          Release_agent-->>Release: Confirm_rounds, humanSteps, served, stopNote
          Release->>Release_agent: Rerun (jobNote, jobUrl, repo)
          Release_agent-->>Release: Rerun_rounds, jobUrl
          Note over Release: again: Merge —failed→ MergeStopped
          Note over Release: again: Watch —failed→ WatchStopped
          Note over Release: again: Confirm —failed→ ConfirmStopped
          Note over Release: again: Rerun —rerun→ Watch
          Note over Release: again: Rerun —failed→ RerunStopped
          Release->>Shared: PublishReleased writes releases/*.md
          Note over Release: again: Find —failed→ FindStopped
          Note over Release: again: AskHuman —failed→ AskHumanStopped
          Note over Release: again: FindStopped —findStopped→ AskHuman
          Note over Release: again: TakeHold —holdTaken→ AskHuman
          Note over Release: again: GateVersionChildFailed —gateVersionChildFailed→ AskHuman
          Note over Release: again: AskHumanStopped —askHumanStopped→ PublishStopped
          Note over Release: again: NewPackages —brandNew→ AskHuman
          Note over Release: again: Publish —versionNotMerged→ AskHuman
          Note over Release: again: Publish —noTrust→ AskHuman
          Note over Release: again: Publish —jobFailedAgain→ AskHuman
          Note over Release: again: Publish —notServed→ AskHuman
          Note over Release: again: Publish —mergeStopped→ AskHuman
          Note over Release: again: Publish —watchStopped→ AskHuman
          Note over Release: again: Publish —rerunStopped→ AskHuman
          Note over Release: again: Publish —confirmStopped→ AskHuman
        Release-->>-Layers: released | nothingToRelease | releaseWaiting (ReleaseLayer joins)
      end
      Note over Layers: again: HeldIssues —heldWaiting→ ReleaseLayer
      Note over Layers: again: ReleaseLayer —layerReleased→ NextLayer
      Note over Layers: again: ReleaseLayer —layerWaiting→ NextLayer
      Note over Layers: again: HeldIssuesChildFailed —heldIssuesChildFailed→ ReleaseLayer
      Note over Layers: again: ReleaseLayerChildFailed —releaseLayerChildFailed→ NextLayer
    Layers-->>-FollowUp: layersDone (Releases joins)
  end
  Note over FollowUp: HandOff
  Note over FollowUp: Leftovers
  Shared-->>FollowUp: ListFailed reads failures/layers.md
  Shared-->>FollowUp: ListFailed reads lanes/*-first.md
  Shared-->>FollowUp: ListFailed reads lanes/*-held.md
  Shared-->>FollowUp: ListFailed reads releases/*.md
  FollowUp->>FollowUp_agent: HoldFailed (failed.md, failure-reasons.md, lanes, workspace)
  FollowUp_agent-->>FollowUp: HoldFailed_rounds, failedLines
  Note over FollowUp: again: HoldFailed —failuresHeld→ Gather
  Note over FollowUp: again: HoldFailed —failed→ HoldFailedStopped
  Note over FollowUp: again: HoldFailedStopped —holdFailedStopped→ Gather
  FollowUp->>FollowUp_agent: Checkpoint (results.md, waiting.md, rootTicket, workspace)
  FollowUp_agent-->>FollowUp: Checkpoint_rounds, commentUrl
  FollowUp->>FollowUp_agent: Note (handoff.md, results.md, waiting.md, rootTicket, workspace)
  FollowUp_agent-->>FollowUp: handoff.md, Note_rounds, linkUrl, noteUrl
  FollowUp->>FollowUp_agent: Label (waiting.md, rootTicket)
  FollowUp_agent-->>FollowUp: Label_rounds, labelled
  Note over FollowUp: again: Checkpoint —failed→ CheckpointStopped
  Note over FollowUp: again: Note —noteLinked→ AnyWaiting
  Note over FollowUp: again: Note —failed→ NoteStopped
  Note over FollowUp: again: CheckpointStopped —checkpointStopped→ Report
  Note over FollowUp: again: AnyWaiting —none→ Report
  Note over FollowUp: again: NoteStopped —noteStopped→ Report
  Note over FollowUp: again: Label —marked→ Report
  Note over FollowUp: again: Label —failed→ LabelStopped
  Note over FollowUp: again: LabelStopped —labelStopped→ Report
  Note over FollowUp: again: Collect —failed→ CollectStopped
  Note over FollowUp: again: Prepare —attachStopped→ TellStopped
  Note over FollowUp: again: CollectStopped —collectStopped→ TellStopped
  Note over FollowUp: again: Lanes —someWaiting→ Releases
  Note over FollowUp: again: RecordAside —noTicket→ EndNothingToDo
  Note over FollowUp: again: RecordAside —checkFailed→ EndNothingToDo
  Note over FollowUp: again: RecordAside —failed→ EndNothingToDo
  Note over FollowUp: again: LanesChildFailed —lanesChildFailed→ Releases
  Note over FollowUp: again: ReleasesChildFailed —releasesChildFailed→ HandOff
```

