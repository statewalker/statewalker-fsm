# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (5568 lines) into 147 files (55134 lines). 74 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Followup 65 pairs, 19 covering routes; Gate 45 pairs, 14 covering routes; Lane 33 pairs, 12 covering routes; Release 35 pairs, 10 covering routes; 19 ms)
cases: ok (75 table leaves, 17413 cases, 31 from cases.json; 28659 ms)
  paths-needed: 62 crossings, 42 covered, 20 no path checks; keep 5 of 75 paths: commit-note-failed, gate-fix-not-fixed-elsewhere-something-waits, gate-judge-passes-spent-elsewhere, real-link-note-note-linked, release-confirm-versions-revise-elsewhere
  NEEDED      Followup: parameter checkout of Lane (RunLanes → Lane/OpenLane, Lane/GateIssue): no path checks it where it is used
  NEEDED      Followup: parameter notes of Lane (RunLanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter firstBranch of Lane (RunLanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (RunLanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter home of Lane (RunLanes → Lane/GateIssue): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      Followup: parameter home of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      Gate: var decision (Judge → AfterFix): no path checks it where it is used
  NEEDED      Lane: var laneWaits (OpenLane, Work, GateIssue, ClaimStopped, WorkStopped, GateIssueChildFailed → NextIssue): no path checks it where it is used
  NEEDED      Lane: var skipRow (Claim, Work, GateIssue, ClaimStopped, WorkStopped, GateIssueChildFailed, PostWaitingStopped → RecordSkipped, PostWaitingStopped): no path checks it where it is used
  NEEDED      Lane: var blocked (Claim, Work, GateIssue, ClaimStopped, WorkStopped, GateIssueChildFailed → NextIssue): no path checks it where it is used
  NEEDED      Lane: var pr (Work → GateIssue, GateIssueChildFailed, RecordGate): no path checks it where it is used
  NEEDED      Lane: var headSha (Work → GateIssue): no path checks it where it is used
  NEEDED      Lane: var filed (Work → GateIssueChildFailed, RecordGate): no path checks it where it is used
  NEEDED      Lane: parameter kind of Gate (GateIssue → Gate/Kind): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (GateIssue → Gate/CloseMerged, Gate/CloseCleared, Gate/CloseWaiting): no path checks it where it is used
  NEEDED      Release: var firstPublish (HandBackVersion → GateVersion, NewPackage): no path checks it where it is used
  NEEDED      Release: var headSha (HandBackVersion → GateVersion): no path checks it where it is used
  NEEDED      Release: parameter kind of Gate (GateVersion → Gate/Kind): no path checks it where it is used
  NEEDED      Release: parameter ticket of Gate (GateVersion → Gate/CloseMerged, Gate/CloseCleared, Gate/CloseWaiting): no path checks it where it is used
  branches: 17 decision branches, 12 taken by a path
  BRANCH      Gate/AfterFix:criticalFixed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:fixesIn: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/Kind:issueKind: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/Kind:versionKind: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/Kind:firstPublishKind: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       brief-lanes-failed (stoppedEarly)
PASS       brief-lanes-stopped (stoppedEarly)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       checkpoint-stopped (resolved)
PASS       collect-failed (stoppedEarly)
PASS       collect-wayfinder-collected (resolved)
PASS       commit-note-failed (resolved)
PASS       commit-note-revised (resolved)
PASS       commit-note-stopped (resolved)
PASS       draft-note-failed (resolved)
PASS       draft-note-stopped (resolved)
PASS       flag-root-failed (resolved)
PASS       flag-root-labelled (resolved)
PASS       flag-root-stopped (resolved)
PASS       flag-root-waiting-commented (resolved)
PASS       gate-after-fix-fixes-in-elsewhere (waitingOnHuman)
PASS       gate-fix-not-fixed-elsewhere-something-waits (waitingOnHuman)
PASS       gate-fix-revise-elsewhere (waitingOnHuman)
PASS       gate-fix-revise-layer-left (resolved)
PASS       gate-fix-stopped-fix-stopped-elsewhere (waitingOnHuman)
PASS       gate-judge-fix-then-merge-elsewhere (waitingOnHuman)
PASS       gate-judge-fix-then-merge-layer-left (resolved)
PASS       gate-judge-fix-then-reverify-twice-elsewhere (waitingOnHuman)
PASS       gate-judge-fix-then-reverify-twice-layer-left (resolved)
PASS       gate-judge-passes-spent-elsewhere (waitingOnHuman)
PASS       gate-judge-revise-elsewhere (waitingOnHuman)
PASS       gate-judge-revise-layer-left (resolved)
PASS       gate-judge-stopped-judge-stopped-elsewhere (waitingOnHuman)
PASS       gate-merge-issue-not-merged-elsewhere-something-waits (waitingOnHuman)
PASS       gate-merge-issue-revise-layer-left (resolved)
PASS       gate-merge-issue-stopped-merge-issue-stopped-elsewhere-something-waits (waitingOnHuman)
PASS       gate-merge-version-revise-elsewhere (waitingOnHuman)
PASS       gate-merge-version-stopped-merge-version-stopped-elsewhere (waitingOnHuman)
PASS       gate-post-waiting-revise-elsewhere (waitingOnHuman)
PASS       gate-post-waiting-stopped-post-waiting-stopped-elsewhere (waitingOnHuman)
PASS       gate-review-revise-elsewhere (waitingOnHuman)
PASS       gate-review-revise-layer-left (resolved)
PASS       gate-review-stopped-review-stopped-elsewhere (waitingOnHuman)
PASS       lane-claim-claimed-elsewhere-elsewhere-something-waits (waitingOnHuman)
PASS       lane-claim-revise-layer-left (resolved)
PASS       lane-claim-stopped-claim-stopped-twice-elsewhere-something-waits (waitingOnHuman)
PASS       lane-post-waiting-revise-elsewhere-something-waits (waitingOnHuman)
PASS       lane-post-waiting-stopped-post-waiting-stopped-twice-elsewhere-something-waits (waitingOnHuman)
PASS       lane-post-waiting-waiting-posted-twice-elsewhere-something-waits (waitingOnHuman)
PASS       lane-work-revise-layer-left (resolved)
PASS       link-note-failed (resolved)
PASS       link-note-note-linked (resolved)
PASS       link-note-stopped (resolved)
PASS       more-layers-layer-left-claim-layers-released-root-named (resolved)
PASS       nothing-to-work (nothingToWork)
PASS       prepare-check-failed (stoppedEarly)
PASS       prepare-failed (stoppedEarly)
PASS       release-confirm-versions-revise-elsewhere (waitingOnHuman)
PASS       release-confirm-versions-revise-layer-left (resolved)
PASS       release-confirm-versions-stopped-confirm-versions-stopped-elsewhere (waitingOnHuman)
PASS       release-hand-back-version-new-package-handed-back-elsewhere (waitingOnHuman)
PASS       release-hand-back-version-revise-elsewhere (waitingOnHuman)
PASS       release-hand-back-version-revise-layer-left (resolved)
PASS       release-hand-back-version-stopped-hand-back-version-stopped-elsewhere (waitingOnHuman)
PASS       release-layer-layer-waiting (waitingOnHuman)
PASS       release-new-package-first-publish-needed-elsewhere (waitingOnHuman)
PASS       release-new-package-packages-known-elsewhere (waitingOnHuman)
PASS       release-new-package-packages-known-layer-left (resolved)
PASS       release-post-waiting-revise-elsewhere (waitingOnHuman)
PASS       release-post-waiting-stopped-post-waiting-stopped-elsewhere (waitingOnHuman)
PASS       release-watch-publish-job-green-elsewhere (waitingOnHuman)
PASS       release-watch-publish-no-trusted-publisher-elsewhere (waitingOnHuman)
PASS       release-watch-publish-revise-elsewhere (waitingOnHuman)
PASS       release-watch-publish-revise-layer-left (resolved)
PASS       release-watch-publish-stopped-watch-publish-stopped-elsewhere (waitingOnHuman)
PASS       resolved-layer-left (resolved)
PASS       run-lanes-lanes-left-open-something-waits (waitingOnHuman)
PASS       stopped-early (stoppedEarly)
  unproved  Followup: 4 of 65 pair(s) no path's trace takes, each on a covering route: RunLanes:childFailed, RunLanesChildFailed:runLanesChildFailed, Releases/ReleaseLayer:childFailed, Releases/ReleaseLayerChildFailed:releaseLayerChildFailed
  unproved  Gate: 6 of 45 pair(s) no path's trace takes, each on a covering route: Verdict/Review:checkFailed, Verdict/Judge:checkFailed, PostWaiting:checkFailed, Verdict/Fix:checkFailed, MergeIssue:checkFailed, MergeVersion:checkFailed
  unproved  Lane: 6 of 33 pair(s) no path's trace takes, each on a covering route: IssueWork/GateIssue:childFailed, IssueWork/Claim:checkFailed, IssueWork/GateIssueChildFailed:gateIssueChildFailed, IssueWork/Work:checkFailed, AskBranch:reask, IssueWork/PostWaiting:checkFailed
  unproved  Release: 6 of 35 pair(s) no path's trace takes, each on a covering route: GateVersion:childFailed, GateVersionChildFailed:gateVersionChildFailed, HandBackVersion:checkFailed, PostWaiting:checkFailed, Publish/WatchPublish:checkFailed, Publish/ConfirmVersions:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Followup/RunLanesChildFailed: no generated path sends runLanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/ReleaseLayerChildFailed: no generated path sends releaseLayerChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/GateIssueChildFailed: no generated path sends gateIssueChildFailed (a path made for it stops: RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Release/GateVersionChildFailed: no generated path sends gateVersionChildFailed (a path made for it stops: ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Followup/ReportDone: reportedDone → the end resolved: sent as resolved
EVENT   Followup/ReportWaiting: reportedWaiting → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/ReportStopped: reportedStopped → the end stoppedEarly: sent as stoppedEarly
EVENT   Release/CloseGateOpen: gateOpenRecorded → the end releaseWaiting: sent as releaseWaiting
```

## Findings

- contested `cover:Followup/RunLanesChildFailed`: no generated path sends runLanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play.
- contested `cover:Followup/ReleaseLayerChildFailed`: no generated path sends releaseLayerChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play.
- contested `cover:Lane/GateIssueChildFailed`: no generated path sends gateIssueChildFailed (a path made for it stops: RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play.
- contested `cover:Release/GateVersionChildFailed`: no generated path sends gateVersionChildFailed (a path made for it stops: ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play.
- unchecked `needed:Followup`: parameter checkout of Lane (RunLanes → Lane/OpenLane, Lane/GateIssue): no path checks it where it is used
- unchecked `needed:Followup`: parameter notes of Lane (RunLanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter firstBranch of Lane (RunLanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter laneBrief of Lane (RunLanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter home of Lane (RunLanes → Lane/GateIssue): no path checks it where it is used
- unchecked `needed:Followup`: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:Followup`: parameter home of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:Gate`: var decision (Judge → AfterFix): no path checks it where it is used
- unchecked `needed:Lane`: var laneWaits (OpenLane, Work, GateIssue, ClaimStopped, WorkStopped, GateIssueChildFailed → NextIssue): no path checks it where it is used
- unchecked `needed:Lane`: var skipRow (Claim, Work, GateIssue, ClaimStopped, WorkStopped, GateIssueChildFailed, PostWaitingStopped → RecordSkipped, PostWaitingStopped): no path checks it where it is used
- unchecked `needed:Lane`: var blocked (Claim, Work, GateIssue, ClaimStopped, WorkStopped, GateIssueChildFailed → NextIssue): no path checks it where it is used
- unchecked `needed:Lane`: var pr (Work → GateIssue, GateIssueChildFailed, RecordGate): no path checks it where it is used
- unchecked `needed:Lane`: var headSha (Work → GateIssue): no path checks it where it is used
- unchecked `needed:Lane`: var filed (Work → GateIssueChildFailed, RecordGate): no path checks it where it is used
- unchecked `needed:Lane`: parameter kind of Gate (GateIssue → Gate/Kind): no path checks it where it is used
- unchecked `needed:Lane`: parameter ticket of Gate (GateIssue → Gate/CloseMerged, Gate/CloseCleared, Gate/CloseWaiting): no path checks it where it is used
- unchecked `needed:Release`: var firstPublish (HandBackVersion → GateVersion, NewPackage): no path checks it where it is used
- unchecked `needed:Release`: var headSha (HandBackVersion → GateVersion): no path checks it where it is used
- unchecked `needed:Release`: parameter kind of Gate (GateVersion → Gate/Kind): no path checks it where it is used
- unchecked `needed:Release`: parameter ticket of Gate (GateVersion → Gate/CloseMerged, Gate/CloseCleared, Gate/CloseWaiting): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `nothing-to-work` | `nothingToWork` | the shortest route to the end `nothingToWork` |
| `stopped-early` | `stoppedEarly` | the shortest route to the end `stoppedEarly` |
| `link-note-note-linked` | `resolved` | `LinkNote` sends `noteLinked` back to `FlagRoot` once |
| `flag-root-labelled` | `resolved` | `FlagRoot` sends `labelled` back to `AnythingWaits` once |
| `flag-root-waiting-commented` | `resolved` | `FlagRoot` sends `waitingCommented` back to `AnythingWaits` once |
| `brief-lanes-stopped` | `stoppedEarly` | `BriefLanesStopped` sends `briefLanesStopped` back to `ReportStopped` once |
| `checkpoint-stopped` | `resolved` | `CheckpointStopped` sends `checkpointStopped` back to `DraftNote` once |
| `draft-note-stopped` | `resolved` | `DraftNoteStopped` sends `draftNoteStopped` back to `FlagRoot` once |
| `commit-note-stopped` | `resolved` | `CommitNoteStopped` sends `commitNoteStopped` back to `FlagRoot` once |
| `link-note-stopped` | `resolved` | `LinkNoteStopped` sends `linkNoteStopped` back to `FlagRoot` once |
| `flag-root-stopped` | `resolved` | `FlagRootStopped` sends `flagRootStopped` back to `AnythingWaits` once |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint`, `DraftNote`, `FlagRoot` |
| `commit-note-revised` | `resolved` | the check sends a malformed answer back once: `CommitNote`, `LinkNote` |
| `collect-wayfinder-collected` | `resolved` | `Collect` sends `wayfinderCollected` |
| `collect-failed` | `stoppedEarly` | `Collect` sends `failed` |
| `prepare-check-failed` | `stoppedEarly` | `Prepare` sends `checkFailed` |
| `prepare-failed` | `stoppedEarly` | `Prepare` sends `failed` |
| `brief-lanes-failed` | `stoppedEarly` | `BriefLanes` sends `failed` |
| `release-layer-layer-waiting` | `waitingOnHuman` | `ReleaseLayer` sends `layerWaiting` |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` |
| `draft-note-failed` | `resolved` | `DraftNote` sends `failed` |
| `commit-note-failed` | `resolved` | `CommitNote` sends `failed` |
| `link-note-failed` | `resolved` | `LinkNote` sends `failed` |
| `flag-root-failed` | `resolved` | `FlagRoot` sends `failed` |
| `release-hand-back-version-new-package-handed-back-elsewhere` | `waitingOnHuman` | one Release: `HandBackVersion` sends `newPackageHandedBack`, on the route of `release-layer-layer-waiting` |
| `release-new-package-first-publish-needed-elsewhere` | `waitingOnHuman` | one Release: `NewPackage` sends `firstPublishNeeded`, on the route of `release-layer-layer-waiting` |
| `release-new-package-packages-known-elsewhere` | `waitingOnHuman` | one Release: `NewPackage` sends `packagesKnown`, on the route of `release-layer-layer-waiting` |
| `release-watch-publish-job-green-elsewhere` | `waitingOnHuman` | one Release: `WatchPublish` sends `jobGreen`, on the route of `release-layer-layer-waiting` |
| `release-watch-publish-no-trusted-publisher-elsewhere` | `waitingOnHuman` | one Release: `WatchPublish` sends `noTrustedPublisher`, on the route of `release-layer-layer-waiting` |
| `release-hand-back-version-stopped-hand-back-version-stopped-elsewhere` | `waitingOnHuman` | one Release: `HandBackVersionStopped` sends `handBackVersionStopped`, on the route of `release-layer-layer-waiting` |
| `release-watch-publish-stopped-watch-publish-stopped-elsewhere` | `waitingOnHuman` | one Release: `WatchPublishStopped` sends `watchPublishStopped`, on the route of `release-layer-layer-waiting` |
| `release-confirm-versions-stopped-confirm-versions-stopped-elsewhere` | `waitingOnHuman` | one Release: `ConfirmVersionsStopped` sends `confirmVersionsStopped`, on the route of `release-layer-layer-waiting` |
| `release-post-waiting-stopped-post-waiting-stopped-elsewhere` | `waitingOnHuman` | one Release: `PostWaitingStopped` sends `postWaitingStopped`, on the route of `release-layer-layer-waiting` |
| `release-hand-back-version-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `HandBackVersion`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `release-watch-publish-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `WatchPublish`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `release-confirm-versions-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `ConfirmVersions`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `release-post-waiting-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `PostWaiting`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `gate-judge-passes-spent-elsewhere` | `waitingOnHuman` | one Gate: loop `reverifyPasses` spent, `Judge` sends `passesSpent`, on the route of `release-layer-layer-waiting` |
| `gate-judge-fix-then-reverify-twice-elsewhere` | `waitingOnHuman` | one Gate: loop `reverifyPasses` taken twice, on the route of `release-layer-layer-waiting` |
| `gate-judge-fix-then-merge-elsewhere` | `waitingOnHuman` | one Gate: `Judge` sends `fixThenMerge`, on the route of `release-layer-layer-waiting` |
| `gate-after-fix-fixes-in-elsewhere` | `waitingOnHuman` | one Gate: `AfterFix` sends `fixesIn`, on the route of `release-layer-layer-waiting` |
| `gate-review-stopped-review-stopped-elsewhere` | `waitingOnHuman` | one Gate: `ReviewStopped` sends `reviewStopped`, on the route of `release-layer-layer-waiting` |
| `gate-judge-stopped-judge-stopped-elsewhere` | `waitingOnHuman` | one Gate: `JudgeStopped` sends `judgeStopped`, on the route of `release-layer-layer-waiting` |
| `gate-fix-stopped-fix-stopped-elsewhere` | `waitingOnHuman` | one Gate: `FixStopped` sends `fixStopped`, on the route of `release-layer-layer-waiting` |
| `gate-merge-version-stopped-merge-version-stopped-elsewhere` | `waitingOnHuman` | one Gate: `MergeVersionStopped` sends `mergeVersionStopped`, on the route of `release-layer-layer-waiting` |
| `gate-post-waiting-stopped-post-waiting-stopped-elsewhere` | `waitingOnHuman` | one Gate: `PostWaitingStopped` sends `postWaitingStopped`, on the route of `release-layer-layer-waiting` |
| `gate-review-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Review`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `gate-judge-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Judge`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `gate-fix-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `Fix`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `gate-merge-version-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `MergeVersion`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `gate-post-waiting-revise-elsewhere` | `waitingOnHuman` | one Gate: the check sends `PostWaiting`'s malformed answer back once, on the route of `release-layer-layer-waiting` |
| `resolved-layer-left` | `resolved` | the shortest route to the end `resolved`; there `MoreLayers` sends `layerLeft` |
| `run-lanes-lanes-left-open-something-waits` | `waitingOnHuman` | `RunLanes` sends `lanesLeftOpen`; there `AnythingWaits` sends `somethingWaits` |
| `lane-post-waiting-waiting-posted-twice-elsewhere-something-waits` | `waitingOnHuman` | one Lane: `PostWaiting` sends `waitingPosted` back to `RecordSkipped` twice, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `lane-claim-stopped-claim-stopped-twice-elsewhere-something-waits` | `waitingOnHuman` | one Lane: `ClaimStopped` sends `claimStopped` back to `RecordSkipped` twice, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `lane-post-waiting-stopped-post-waiting-stopped-twice-elsewhere-something-waits` | `waitingOnHuman` | one Lane: `PostWaitingStopped` sends `postWaitingStopped` back to `RecordSkipped` twice, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `lane-claim-claimed-elsewhere-elsewhere-something-waits` | `waitingOnHuman` | one Lane: `Claim` sends `claimedElsewhere`, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `lane-claim-revise-layer-left` | `resolved` | one Lane: the check sends `Claim`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `lane-work-revise-layer-left` | `resolved` | one Lane: the check sends `Work`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `lane-post-waiting-revise-elsewhere-something-waits` | `waitingOnHuman` | one Lane: the check sends `PostWaiting`'s malformed answer back once, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `gate-judge-fix-then-reverify-twice-layer-left` | `resolved` | one Gate: loop `reverifyPasses` taken twice, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `gate-judge-fix-then-merge-layer-left` | `resolved` | one Gate: `Judge` sends `fixThenMerge`, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `gate-fix-not-fixed-elsewhere-something-waits` | `waitingOnHuman` | one Gate: `Fix` sends `notFixed`, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `gate-merge-issue-not-merged-elsewhere-something-waits` | `waitingOnHuman` | one Gate: `MergeIssue` sends `notMerged`, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `gate-merge-issue-stopped-merge-issue-stopped-elsewhere-something-waits` | `waitingOnHuman` | one Gate: `MergeIssueStopped` sends `mergeIssueStopped`, on the route of `run-lanes-lanes-left-open`; there `AnythingWaits` sends `somethingWaits` |
| `gate-review-revise-layer-left` | `resolved` | one Gate: the check sends `Review`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `gate-judge-revise-layer-left` | `resolved` | one Gate: the check sends `Judge`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `gate-fix-revise-layer-left` | `resolved` | one Gate: the check sends `Fix`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `gate-merge-issue-revise-layer-left` | `resolved` | one Gate: the check sends `MergeIssue`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `release-new-package-packages-known-layer-left` | `resolved` | one Release: `NewPackage` sends `packagesKnown`, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `release-hand-back-version-revise-layer-left` | `resolved` | one Release: the check sends `HandBackVersion`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `release-watch-publish-revise-layer-left` | `resolved` | one Release: the check sends `WatchPublish`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `release-confirm-versions-revise-layer-left` | `resolved` | one Release: the check sends `ConfirmVersions`'s malformed answer back once, on the route of `resolved`; there `MoreLayers` sends `layerLeft` |
| `more-layers-layer-left-claim-layers-released-root-named` | `resolved` | `MoreLayers` sends `layerLeft` back to `ReleaseLayer` twice, the second round with the same answers; a child sends `revise` at `Claim`; there `MoreLayers` sends `layersReleased`; there `HasRoot` sends `rootNamed` |

Notes:
- no writer of pending before it is read
- no writer of anyWaits before it is read
- path waiting-on-human dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path more-layers-layer-left dropped: not realizable by the generated data (MoreLayers sends layersReleased, not layerLeft)
- path more-layers-layer-left-once dropped: not realizable by the generated data (MoreLayers sends layersReleased, not layerLeft)
- path collect-revised dropped: not realizable by the generated data (Collect sends revise, not listCollected)
- path more-layers-layer-left-waiting-on-human dropped: not realizable by the generated data (MoreLayers sends layersReleased, not layerLeft)
- path lane-post-waiting-waiting-posted-twice dropped: not realizable by the generated data (RunLanes: Lane never sends PostWaiting:waitingPosted)
- path lane-next-issue-issue-left-twice dropped: not realizable by the generated data (RunLanes: Lane never sends NextIssue:issueLeft)
- path lane-next-issue-issue-left-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends NextIssue:issueLeft)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-claim-stopped-claim-stopped-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ClaimStopped:claimStopped)
- path lane-work-stopped-work-stopped-twice dropped: not realizable by the generated data (RunLanes: Lane never sends WorkStopped:workStopped)
- path lane-work-stopped-work-stopped-twice-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-gate-issue-child-failed-gate-issue-child-failed-twice dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-gate-issue-child-failed-gate-issue-child-failed-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-post-waiting-stopped-post-waiting-stopped-twice dropped: not realizable by the generated data (RunLanes: Lane never sends PostWaitingStopped:postWaitingStopped)
- path lane-claim-claimed-elsewhere dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path lane-work-needs-human dropped: not realizable by the generated data (RunLanes: Lane never sends Work:needsHuman)
- path lane-work-needs-human-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-post-waiting-waiting-posted dropped: not realizable by the generated data (RunLanes: Lane never sends PostWaiting:waitingPosted)
- path lane-post-waiting-waiting-posted-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-next-issue-lane-empty-waiting dropped: not realizable by the generated data (RunLanes: Lane never sends NextIssue:laneEmptyWaiting)
- path lane-next-issue-lane-empty-waiting-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-next-issue-branch-blocked dropped: not realizable by the generated data (RunLanes: Lane never sends NextIssue:branchBlocked)
- path lane-next-issue-branch-blocked-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-ask-branch-branch-given dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-ask-branch-no-branch dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:noBranch)
- path lane-ask-branch-no-branch-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-claim-stopped-claim-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends ClaimStopped:claimStopped)
- path lane-claim-stopped-claim-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-work-stopped-work-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends WorkStopped:workStopped)
- path lane-work-stopped-work-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-gate-issue-child-failed-gate-issue-child-failed dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-gate-issue-child-failed-gate-issue-child-failed-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-post-waiting-stopped-post-waiting-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends PostWaitingStopped:postWaitingStopped)
- path lane-post-waiting-stopped-post-waiting-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-claim-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-work-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path lane-post-waiting-revise dropped: not realizable by the generated data (RunLanes: Lane never sends PostWaiting:revise)
- path gate-judge-passes-spent-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-judge-fix-then-reverify-twice-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-judge-fix-then-reverify-twice-left dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path gate-judge-fix-then-reverify-twice-left-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-after-fix-critical-fixed-twice dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path gate-after-fix-critical-fixed-twice-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-judge-fix-then-merge-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-fix-fixed dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path gate-fix-fixed-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-fix-not-fixed dropped: not realizable by the generated data (RunLanes: Lane never sends Fix:notFixed (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends Fix:notFixed))
- path gate-after-fix-critical-fixed dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path gate-after-fix-critical-fixed-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-after-fix-fixes-in-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-kind-version-kind dropped: not realizable by the generated data (RunLanes: Lane never sends Kind:versionKind (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends Kind:versionKind))
- path gate-kind-version-kind-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends Kind:versionKind (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends Kind:versionKind))
- path gate-kind-first-publish-kind dropped: not realizable by the generated data (RunLanes: Lane never sends Kind:firstPublishKind (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends Kind:firstPublishKind))
- path gate-kind-first-publish-kind-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends Kind:firstPublishKind (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends Kind:firstPublishKind))
- path gate-merge-issue-not-merged dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssue:notMerged (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeIssue:notMerged))
- path gate-merge-version-merged-by-session dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:mergedBySession (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersion:mergedBySession))
- path gate-merge-version-merged-by-session-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:mergedBySession (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersion:mergedBySession))
- path gate-merge-version-not-merged dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:notMerged (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersion:notMerged))
- path gate-merge-version-not-merged-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:notMerged (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersion:notMerged))
- path gate-review-stopped-review-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-judge-stopped-judge-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-fix-stopped-fix-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-merge-issue-stopped-merge-issue-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssueStopped:mergeIssueStopped (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeIssueStopped:mergeIssueStopped))
- path gate-merge-version-stopped-merge-version-stopped-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersionStopped:mergeVersionStopped (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersionStopped:mergeVersionStopped))
- path gate-post-waiting-stopped-post-waiting-stopped-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-review-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-judge-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-fix-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-merge-issue-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path gate-merge-version-revise-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:revise (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersion:revise))
- path gate-post-waiting-revise-elsewhere dropped: not realizable by the generated data (AnythingWaits sends somethingWaits, not nothingWaits)
- path release-confirm-versions-versions-served dropped: not realizable by the generated data (MoreLayers sends layerLeft, not layersReleased)
- path release-confirm-versions-versions-served-elsewhere dropped: not realizable by the generated data (ReleaseLayer: Release never sends ConfirmVersions:versionsServed)
- path release-gate-version-child-failed-gate-version-child-failed dropped: not realizable by the generated data (ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed)
- path release-gate-version-child-failed-gate-version-child-failed-elsewhere dropped: not realizable by the generated data (ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed)
- path gate-merge-issue-not-merged dropped: not realizable by the generated data (ReleaseLayer: Release never sends MergeIssue:notMerged (HandBackVersion:versionHandedBack > GateVersion Gate never sends MergeIssue:notMerged))
- path gate-merge-issue-stopped-merge-issue-stopped dropped: not realizable by the generated data (ReleaseLayer: Release never sends MergeIssueStopped:mergeIssueStopped (HandBackVersion:versionHandedBack > GateVersion Gate never sends MergeIssueStopped:mergeIssueStopped))
- path gate-merge-issue-revise-elsewhere dropped: not realizable by the generated data (ReleaseLayer: Release never sends MergeIssue:revise (HandBackVersion:versionHandedBack > GateVersion Gate never sends MergeIssue:revise))
- path run-lanes-lanes-left-open-none dropped: not realizable by the generated data (ReleaseLayer sends layerWaiting, not layerDone)
- path gate-merge-version-revise-layer-left dropped: not realizable by the generated data (RunLanes: Lane never sends MergeVersion:revise (OpenLane:laneOpened > Claim:claimed > Work:handedBack > GateIssue:issueLeftOpen > RecordGate:gateRecorded > NextIssue:branchBlocked > AskBranch:branchGiven > Claim:claimed > Work:handedBack > GateIssue Gate never sends MergeVersion:revise))
- path more-layers-layer-left-claim dropped: not realizable by the generated data (MoreLayers sends layersReleased, not layerLeft)
- path more-layers-layer-left-once-claim dropped: not realizable by the generated data (MoreLayers sends layersReleased, not layerLeft)
- path more-layers-layer-left-waiting-on-human-claim dropped: not realizable by the generated data (MoreLayers sends layersReleased, not layerLeft)
- path more-layers-layer-left-once-claim-layers-released dropped: not realizable by the generated data (HasRoot sends rootNamed, not noRoot)
- path more-layers-layer-left-waiting-on-human-claim-layers-released dropped: not realizable by the generated data (HasRoot sends rootNamed, not noRoot)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Do the three passes count the first review? | No: three re-verification passes after the first review. The text counts passes on the re-verify step ("re-verify after a critical fix (at most three passes)", "A re-verification pass reviews only the fix diff"), so the first review is not one of them. | fact | Gate.loops.reverifyPasses: bound 3 on the re-verifications, the first review not counted |
| `child-failure:Followup/RunLanes.next.childFailed` | when one Lane child fails, what happens to the others and to Followup? Today the whole run fails | The other lanes run to completion and Followup does not fail. The failed lane's unfinished issues go to Waiting on human with what failed, any open pull request stays open, and that repository is not released by this run unless its release was already done. The hand-off still happens and reports it. Lanes are independent, and every issue should end merged and closed or waiting on the human. | assume | Followup.RunLanes childFailed → GatherLanes lists the unfinished issues as waiting with what failed; ReleaseLayer.skipIf spares that repository |
| `no-branch` | What happens to the rest of a lane when the human gives no other branch name? | The lane stops and its other issues wait on the human. The text says "The lane then stops for that repository and hands back" and forbids restarting the branch over an open pull request, and the other lanes and the hand-off should not be held up waiting. | fact | Lane.AskBranch noBranch → CloseOpenLane (end laneLeftOpen), restNote lists the issues not started |
| `child-failure:Followup/ReleaseLayer.next.childFailed` | when one Release child fails, what happens to the others and to Followup? Today the whole run fails | The other releases carry on, including higher layers, each through its own gate, and Followup does not fail. The failed repository's release goes to Waiting on human with what failed and appears in the hand-off. A higher layer that really needs the unpublished version will fail its own CI or gate, and then it waits too. | assume | Followup.ReleaseLayer childFailed → GatherReleases lists the release as waiting with what failed; MoreLayers goes on |
| `partial-release` | Is a repository released when some of its issues are still waiting on the human? | Yes: what has merged is released. Each issue ends on its own (merged and closed, or waiting on human), and an unmerged pull request is not part of main, so it need not hold the version pull request. | assume | Followup.ReleaseLayer runs for every lane that handed back, with or without waiting issues |
| `child-failure:Lane/GateIssue.next.childFailed` | when one Gate child fails, what happens to the others and to Lane? Today the whole run fails | Never merge without a completed gate. The pull request stays open with Waiting on human on its issue, saying the gate could not be run and why. As with any pull request left open, the lane stops for that repository and asks for another branch name before its remaining issues. Other lanes continue. | assume | Lane.GateIssue childFailed → PostWaiting on the issue, blocked is true, so NextIssue asks for another branch |
| `layer-blocked` | When a lower layer's release waits on the human, do the higher layers still release? | Yes: they go on, each through its own gate. The layer order says which releases first ("lower layers merge and release first"), and a higher layer that really depends on the unpublished version will fail its CI or gate and wait then. | assume | Followup.ReleaseLayer layerWaiting → GatherReleases → MoreLayers takes the next layer |
| `child-failure:Release/GateVersion.next.childFailed` | when one Gate child fails, what happens to the others and to Release? Today the whole run fails | The version pull request is not merged. It stays open, that repository's release waits on the human with what failed, and other repositories continue. The run as a whole does not fail. | assume | Release.GateVersion childFailed → PostWaiting → CloseWaiting (end releaseWaiting) |
| `no-root` | Where does the hand-off go when the human named a list of issues and no root ticket? | Only into the report to the human, leading with what is blocked on them. The `Waiting on human` comments on the individual issues still apply. No new root ticket is created, since the text does not ask for one and the issues already hold the state. | assume | Followup.HasRoot noRoot → AnythingWaits → the report only |
| `publish-failure` | What happens when the publish job fails for a reason other than a 404, or npm does not serve a version after a green job? | The release waits on the human with what failed (the job and error, or the version npm does not serve). The text does not cover this case, but it is normal practice, and the text's own publish problems (first publish, 404) also go to the human. An evident flake may have its failed job re-run once, under "CI flakes", and the flake is filed in the project's tracker. | assume | Release.WatchPublish jobFailed and ConfirmVersions versionsMissing → PostWaiting; a flake is re-run once and filed (WatchPublish brief) |

## Outside systems and their fakes

- github: GitHub: the issues, pull requests, checks and repositories. Fake: a git repository in `fixtures/work/core`, `fixtures/work/web`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- npm: The npm registry the packages are served from. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- process docs: The home repository's checkout: the process documents, the project table and the two briefs. Fake: a git repository in `fixtures/home`, made by `fixtures/setup.sh`; agents reach it through the start parameter `home`.

## Departures (what the model cannot express)

- A lane of more than about seven issues is not split into batches: The split keeps one agent's context small; here every issue is its own agent call with a fresh context, so no context holds a whole lane. The release follows the last issue, as the last batch's would. (source: "Split a lane of more than about seven issues into sequential batches")
- Issues of different layers may merge at the same time; only the releases go layer by layer: The source starts all lanes at once, and running lanes cannot wait for each other in the model. (source: "so lower layers merge and release first")
- No generated path plays a failed lane: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play. (source: "(assumed) the owner answered what a failed child does")
- No generated path plays a failed release: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play. (source: "(assumed) the owner answered what a failed child does")
- No generated path plays a failed gate on an issue's pull request: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play. (source: "(assumed) the owner answered what a failed child does")
- No generated path plays a failed gate on a version pull request: It can happen, and the owner said what follows, so the route stays. Every agent step inside the child already sends its own failure on to a waiting-on-human result, so the child itself fails only when the engine cannot run it, which no generated path can play. (source: "(assumed) the owner answered what a failed child does")

## Assumptions and ambiguities

- An issue claimed by someone else after the collection is set aside and the lane goes on: The collection sets such issues aside for the same reason. (source: "it has no live claim")
- Bugs come before features even where a bug builds on a feature: The source lists the three ordering rules by rank. (source: "bugs before features")
- Comments on a release go on its version pull request: The source names no other place, and that pull request is what the human acts on. (source: "Comment `Waiting on human: first publish of <package>`")
- The gate also runs on a brand-new package's version pull request, which then stays open: The source gates every version pull request and leaves this one open. (source: "Leave the version pull request that would release it open")

## Out of scope

- disable-model-invocation: It is a setting of the skill's own runtime. (source: "disable-model-invocation: true")
- Why the session runs the gate rather than the lane: It is a reason, not work; the gate is a process of its own here. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `nothingToWork`, `wayfinderCollected`, `listCollected` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/BriefLanes` | session | normal | medium | `briefed` |
| `Followup/Checkpoint` | session | normal | medium | `checkpointed` |
| `Followup/DraftNote` | session | normal | medium | `noteNotNeeded`, `noteDrafted` |
| `Followup/CommitNote` | session | small | low | `noteCommitted` |
| `Followup/LinkNote` | session | small | low | `noteLinked` |
| `Followup/FlagRoot` | session | small | low | `nothingToFlag`, `labelled`, `waitingCommented` |
| `Lane/Claim` | session | small | low | `claimed`, `claimedElsewhere` |
| `Lane/Work` | lane | big | high | `handedBack`, `needsHuman` |
| `Lane/PostWaiting` | session | small | low | `waitingPosted` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `cleared`, `humanNeeded`, `fixThenMerge`, `fixThenReverify` |
| `Gate/Fix` | lane | big | high | `fixed`, `notFixed` |
| `Gate/MergeIssue` | lane | normal | medium | `mergedByLane`, `notMerged` |
| `Gate/MergeVersion` | session | normal | medium | `mergedBySession`, `notMerged` |
| `Gate/PostWaiting` | session | small | low | `waitingPosted` |
| `Release/HandBackVersion` | lane | normal | medium | `versionHandedBack`, `noVersion`, `newPackageHandedBack` |
| `Release/WatchPublish` | session | normal | medium | `jobGreen`, `jobFailed`, `noTrustedPublisher` |
| `Release/ConfirmVersions` | session | small | low | `versionsServed`, `versionsMissing` |
| `Release/PostWaiting` | session | small | low | `waitingPosted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 5568 lines of JSON; 4 process(es), 75 leaves (21 agent), 84 states with composites;
- library: 147 generated files, 55134 lines; 74 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  actor role_human as human
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect (home, request)
  Followup_agent-->>Followup: Collect_rounds, candidates, collectNote, issues, rootKind, rootTicket, setAside
  Followup->>Followup_agent: Prepare (issues, workspace)
  Followup_agent-->>Followup: Prepare_rounds, lanes
  Followup->>Followup_agent: BriefLanes (lane-brief.md, home, sentBriefLanes)
  Followup_agent-->>Followup: lane-brief.md, BriefLanes_rounds, sentBriefLanes
  loop each item of vars.lanes
    Followup->>+Lane: RunLanes spawns Lane (repo, checkout, issues, notes, firstBranch, laneBrief, home)
      Note over Lane: IssueWork
      Lane->>Lane_agent: Claim (home, issue)
      Lane_agent-->>Lane: Claim_rounds, blocked, claimNote, claimUrl, skipRow, waitingSteps
      Lane->>Lane_agent: Work (lane-prompt.md, branch, checkout, home, issue, issueNote, repo)
      Lane_agent-->>Lane: Work_rounds, blocked, ciState, filed, headSha, laneWaits, pr, prOpen, skipRow, waitingSteps
      loop each item of [vars.issue]
        Lane->>+Gate: GateIssue spawns Gate (kind, repo, checkout, pr, headSha, ticket, risk, home)
          Note over Gate: Verdict
          Gate->>Gate_agent: Review (fixes.md, gate-record.md, checkout, fixedSha, headSha, home, pr, repo, reviewedSha, risk)
          Gate_agent-->>Gate: Review_rounds, findings, reviewedSha, toJudge
          Gate->>Gate_agent: Judge (fixes.md, gate-record.md, home, pr, repo, reverifyPasses, reviewedSha, risk, sentJudge, toJudge)
          Gate_agent-->>Gate: gate-record.md, Judge_rounds, decision, humanSteps, judged, reverifyPasses, sentJudge, waitingSteps
          Gate->>Gate_agent: Fix (fixes.md, gate-record.md, checkout, home, judged, pr, sentFix)
          Gate_agent-->>Gate: fixes.md, Fix_rounds, ciState, fixedSha, sentFix, waitingSteps
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —fixThenReverify→ Fix
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: Fix —failed→ FixStopped
          Note over Gate: again: AfterFix —criticalFixed→ Review
          Gate->>Gate_agent: PostWaiting (pr, ticket, waitingSteps)
          Gate_agent-->>Gate: PostWaiting_rounds, commentUrl
          Gate->>Gate_agent: MergeIssue (fixes.md, gate-record.md, fixedSha, headSha, pr, ticket)
          Gate_agent-->>Gate: MergeIssue_rounds, issueState, prState, recordUrl, waitingSteps
          Gate->>Gate_agent: MergeVersion (gate-record.md, fixedSha, headSha, pr)
          Gate_agent-->>Gate: MergeVersion_rounds, prState, recordUrl, waitingSteps
          Gate->>Shared: CloseCleared writes gates/*.md
          Gate->>Shared: CloseWaiting writes gates/*.md
          Gate->>Shared: CloseWaiting writes gates/*-waiting.md
          Gate->>Shared: CloseMerged writes gates/*.md
          Note over Gate: again: Verdict —passesSpent→ PostWaiting
          Note over Gate: again: Verdict —notFixed→ PostWaiting
          Note over Gate: again: Verdict —fixesIn→ Kind
          Note over Gate: again: Verdict —reviewStopped→ PostWaiting
          Note over Gate: again: Verdict —judgeStopped→ PostWaiting
          Note over Gate: again: Verdict —fixStopped→ PostWaiting
          Note over Gate: again: PostWaiting —failed→ PostWaitingStopped
          Note over Gate: again: MergeIssue —notMerged→ PostWaiting
          Note over Gate: again: MergeIssue —failed→ MergeIssueStopped
          Note over Gate: again: MergeVersion —mergedBySession→ CloseMerged
          Note over Gate: again: MergeVersion —notMerged→ PostWaiting
          Note over Gate: again: MergeVersion —failed→ MergeVersionStopped
          Note over Gate: again: PostWaitingStopped —postWaitingStopped→ CloseWaiting
          Note over Gate: again: MergeIssueStopped —mergeIssueStopped→ PostWaiting
          Note over Gate: again: MergeVersionStopped —mergeVersionStopped→ PostWaiting
        Gate-->>-Lane: merged | clearedOpen | leftWaiting (GateIssue joins)
      end
      Lane->>Lane_agent: PostWaiting (issue, waitingSteps)
      Lane_agent-->>Lane: PostWaiting_rounds, commentUrl
      Note over Lane: again: Claim —failed→ ClaimStopped
      Note over Lane: again: Work —failed→ WorkStopped
      Note over Lane: again: ClaimStopped —claimStopped→ RecordSkipped
      Note over Lane: again: PostWaiting —waitingPosted→ RecordSkipped
      Note over Lane: again: PostWaiting —failed→ PostWaitingStopped
      Note over Lane: again: WorkStopped —workStopped→ PostWaiting
      Note over Lane: again: GateIssueChildFailed —gateIssueChildFailed→ PostWaiting
      Note over Lane: again: PostWaitingStopped —postWaitingStopped→ RecordSkipped
      Shared-->>Lane: RecordGate reads gates/*-waiting.md
      Shared-->>Lane: RecordGate reads gates/*.md
      Lane->>Shared: CloseLane writes lanes/*.md
      Lane->>Shared: CloseOpenLane writes lanes/*.md
      Lane->>Shared: CloseOpenLane writes lanes/*-waiting.md
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Note over Lane: again: IssueWork —issueLeftOpen→ RecordGate
      Note over Lane: again: RecordGate —gateRecorded→ NextIssue
      Note over Lane: again: NextIssue —issueLeft→ IssueWork
      Note over Lane: again: AskBranch —branchGiven→ IssueWork
      Note over Lane: again: AskBranch —noBranch→ CloseOpenLane
    Lane-->>-Followup: laneDone | laneLeftOpen (RunLanes joins)
  end
  Shared-->>Followup: GatherLanes reads gates/*-waiting.md
  Shared-->>Followup: GatherLanes reads gates/*.md
  Shared-->>Followup: GatherLanes reads lanes/*-waiting.md
  Shared-->>Followup: GatherLanes reads lanes/*.md
  Note over Followup: Releases
  Shared-->>Followup: ReleaseLayer reads lanes/*.md
  loop each item of vars.pending.filter(l, !vars.pending.exists(m, vars.issues.exists(i, i.repo == m.repo && vars.issues.exists(j, j.repo == l.repo && i.layer < j.layer))))
    Followup->>+Release: ReleaseLayer spawns Release (repo, checkout, mechanics, home, laneBrief)
      Release->>Release_agent: HandBackVersion (checkout, laneBrief, mechanics, repo)
      Release_agent-->>Release: HandBackVersion_rounds, ciState, firstPublish, firstPublishSteps, headSha, pr, releaseNote, versions, waitingSteps
      loop each item of [vars.pr]
        Release->>+Gate: GateVersion spawns Gate (kind, repo, checkout, pr, headSha, ticket, risk, home)
          Note over Gate: Verdict
          Gate->>Gate_agent: Review (fixes.md, gate-record.md, checkout, fixedSha, headSha, home, pr, repo, reviewedSha, risk)
          Gate_agent-->>Gate: Review_rounds, findings, reviewedSha, toJudge
          Gate->>Gate_agent: Judge (fixes.md, gate-record.md, home, pr, repo, reverifyPasses, reviewedSha, risk, sentJudge, toJudge)
          Gate_agent-->>Gate: gate-record.md, Judge_rounds, decision, humanSteps, judged, reverifyPasses, sentJudge, waitingSteps
          Gate->>Gate_agent: Fix (fixes.md, gate-record.md, checkout, home, judged, pr, sentFix)
          Gate_agent-->>Gate: fixes.md, Fix_rounds, ciState, fixedSha, sentFix, waitingSteps
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —fixThenReverify→ Fix
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: Fix —failed→ FixStopped
          Note over Gate: again: AfterFix —criticalFixed→ Review
          Gate->>Gate_agent: PostWaiting (pr, ticket, waitingSteps)
          Gate_agent-->>Gate: PostWaiting_rounds, commentUrl
          Gate->>Gate_agent: MergeIssue (fixes.md, gate-record.md, fixedSha, headSha, pr, ticket)
          Gate_agent-->>Gate: MergeIssue_rounds, issueState, prState, recordUrl, waitingSteps
          Gate->>Gate_agent: MergeVersion (gate-record.md, fixedSha, headSha, pr)
          Gate_agent-->>Gate: MergeVersion_rounds, prState, recordUrl, waitingSteps
          Gate->>Shared: CloseCleared writes gates/*.md
          Gate->>Shared: CloseWaiting writes gates/*.md
          Gate->>Shared: CloseWaiting writes gates/*-waiting.md
          Gate->>Shared: CloseMerged writes gates/*.md
          Note over Gate: again: Verdict —passesSpent→ PostWaiting
          Note over Gate: again: Verdict —notFixed→ PostWaiting
          Note over Gate: again: Verdict —fixesIn→ Kind
          Note over Gate: again: Verdict —reviewStopped→ PostWaiting
          Note over Gate: again: Verdict —judgeStopped→ PostWaiting
          Note over Gate: again: Verdict —fixStopped→ PostWaiting
          Note over Gate: again: PostWaiting —failed→ PostWaitingStopped
          Note over Gate: again: MergeIssue —notMerged→ PostWaiting
          Note over Gate: again: MergeIssue —failed→ MergeIssueStopped
          Note over Gate: again: MergeVersion —mergedBySession→ CloseMerged
          Note over Gate: again: MergeVersion —notMerged→ PostWaiting
          Note over Gate: again: MergeVersion —failed→ MergeVersionStopped
          Note over Gate: again: PostWaitingStopped —postWaitingStopped→ CloseWaiting
          Note over Gate: again: MergeIssueStopped —mergeIssueStopped→ PostWaiting
          Note over Gate: again: MergeVersionStopped —mergeVersionStopped→ PostWaiting
        Gate-->>-Release: merged | clearedOpen | leftWaiting (GateVersion joins)
      end
      Release->>Shared: CloseNothing writes releases/*.md
      Shared-->>Release: CloseGateOpen reads gates/*-waiting.md
      Shared-->>Release: CloseGateOpen reads gates/*.md
      Release->>Shared: CloseGateOpen writes releases/*.md
      Release->>Shared: CloseGateOpen writes releases/*-waiting.md
      Release->>Shared: CloseWaiting writes releases/*.md
      Release->>Shared: CloseWaiting writes releases/*-waiting.md
      Release->>Release_agent: PostWaiting (pr, waitingSteps)
      Release_agent-->>Release: PostWaiting_rounds, commentUrl
      Note over Release: Publish
      Release->>Release_agent: WatchPublish (mechanics, pr, repo, versions)
      Release_agent-->>Release: WatchPublish_rounds, jobState, waitingSteps
      Release->>Release_agent: ConfirmVersions (versions)
      Release_agent-->>Release: ConfirmVersions_rounds, served, waitingSteps
      Note over Release: again: WatchPublish —failed→ WatchPublishStopped
      Note over Release: again: ConfirmVersions —failed→ ConfirmVersionsStopped
      Shared-->>Release: CloseReleased reads gates/*.md
      Release->>Shared: CloseReleased writes releases/*.md
      Note over Release: again: HandBackVersion —newPackageHandedBack→ GateVersion
      Note over Release: again: HandBackVersion —failed→ HandBackVersionStopped
      Note over Release: again: GateVersionChildFailed —gateVersionChildFailed→ PostWaiting
      Note over Release: again: PostWaiting —waitingPosted→ CloseWaiting
      Note over Release: again: PostWaiting —failed→ PostWaitingStopped
      Note over Release: again: Publish —jobFailed→ PostWaiting
      Note over Release: again: Publish —noTrustedPublisher→ PostWaiting
      Note over Release: again: Publish —versionsMissing→ PostWaiting
      Note over Release: again: Publish —watchPublishStopped→ PostWaiting
      Note over Release: again: Publish —confirmVersionsStopped→ PostWaiting
      Note over Release: again: PostWaitingStopped —postWaitingStopped→ CloseWaiting
    Release-->>-Followup: released | releaseWaiting | nothingToRelease (ReleaseLayer joins)
  end
  Shared-->>Followup: GatherReleases reads lanes/*.md
  Shared-->>Followup: GatherReleases reads releases/*-waiting.md
  Shared-->>Followup: GatherReleases reads releases/*.md
  Note over Followup: again: ReleaseLayer —layerWaiting→ GatherReleases
  Note over Followup: again: ReleaseLayerChildFailed —releaseLayerChildFailed→ GatherReleases
  Note over Followup: again: MoreLayers —layerLeft→ ReleaseLayer
  Followup->>Followup_agent: Checkpoint (results.md, waiting.md, home, rootTicket, setAside)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Note over Followup: Note
  Followup->>Followup_agent: DraftNote (handoff-note.md, results.md, waiting.md, home, rootTicket, sentDraftNote)
  Followup_agent-->>Followup: handoff-note.md, DraftNote_rounds, noteReason, sentDraftNote
  Followup->>Followup_agent: CommitNote (handoff-note.md, home, rootTicket, sessionBranch)
  Followup_agent-->>Followup: CommitNote_rounds, noteUrl
  Followup->>Followup_agent: LinkNote (noteUrl, rootTicket)
  Followup_agent-->>Followup: LinkNote_rounds, linkUrl
  Note over Followup: again: DraftNote —failed→ DraftNoteStopped
  Note over Followup: again: CommitNote —failed→ CommitNoteStopped
  Note over Followup: again: LinkNote —failed→ LinkNoteStopped
  Followup->>Followup_agent: FlagRoot (waiting.md, rootKind, rootTicket)
  Followup_agent-->>Followup: FlagRoot_rounds, rootLabels, waitingCount, waitingUrl
  Note over Followup: again: Collect —wayfinderCollected→ Prepare
  Note over Followup: again: Collect —listCollected→ Prepare
  Note over Followup: again: Collect —failed→ CollectStopped
  Note over Followup: again: Prepare —failed→ PrepareStopped
  Note over Followup: again: BriefLanes —failed→ BriefLanesStopped
  Note over Followup: again: PrepareStopped —prepareStopped→ ReportStopped
  Note over Followup: again: RunLanes —lanesLeftOpen→ GatherLanes
  Note over Followup: again: BriefLanesStopped —briefLanesStopped→ ReportStopped
  Note over Followup: again: RunLanesChildFailed —runLanesChildFailed→ GatherLanes
  Note over Followup: again: Checkpoint —failed→ CheckpointStopped
  Note over Followup: again: Note —noteLinked→ FlagRoot
  Note over Followup: again: Note —draftNoteStopped→ FlagRoot
  Note over Followup: again: Note —commitNoteStopped→ FlagRoot
  Note over Followup: again: Note —linkNoteStopped→ FlagRoot
  Note over Followup: again: CheckpointStopped —checkpointStopped→ Note
  Note over Followup: again: FlagRoot —nothingToFlag→ AnythingWaits
  Note over Followup: again: FlagRoot —labelled→ AnythingWaits
  Note over Followup: again: FlagRoot —waitingCommented→ AnythingWaits
  Note over Followup: again: FlagRoot —failed→ FlagRootStopped
  Note over Followup: again: FlagRootStopped —flagRootStopped→ AnythingWaits
```

