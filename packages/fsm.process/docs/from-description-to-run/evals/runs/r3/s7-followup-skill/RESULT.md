# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (5306 lines) into 97 files (25505 lines). 24 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: FollowUp, Gate, Lane, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (FollowUp 64 pairs, 19 covering routes; Gate 34 pairs, 9 covering routes; Lane 42 pairs, 14 covering routes; Release 43 pairs, 14 covering routes; 95 ms)
RULE  NO CASE     Gate/Passes/Judge: fixDecided: no case makes its rule hold (when outputs.event == "fixDecided" && "verdict.md" in files && files["verdict.md"] != "" && hasHeading(files["verdict.md"], "); it reads files["verdict.md"], outputs.decision together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/Judge: no output of its agent takes fixDecided (schema-minimal, its stand-in rows, built from its rule))
RULE  NO CASE     Gate/Passes/Judge: criticalStillOpen: no case makes its rule hold (when outputs.event == "reverifyDecided" && "verdict.md" in files && files["verdict.md"] != "" && hasHeading(files["verdict.md); it reads files["verdict.md"], outputs.decision, vars.reverifications together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/Judge: no output of its agent takes criticalStillOpen (schema-minimal, its stand-in rows, built from its rule))
RULE  NO CASE     Gate/Passes/Judge: reverifyDecided: no case makes its rule hold (when outputs.event == "reverifyDecided" && "verdict.md" in files && files["verdict.md"] != "" && hasHeading(files["verdict.md); it reads files["verdict.md"], outputs.decision, vars.reverifications together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/Judge: no output of its agent takes reverifyDecided (schema-minimal, its stand-in rows, built from its rule))
RULE  NO CASE     Release/Publishing/WaitPublish: noTrustedPublisher: no case makes its rule hold (when outputs.event == "noTrustedPublisher" && has(outputs.releaseSteps) && trim(outputs.releaseSteps) != "" && (outputs.relea); nor with the data its witness route leaves (Release/WaitPublish: no output of its agent takes noTrustedPublisher (schema-minimal, its stand-in rows, built from its rule))
cases: 4 finding(s) (75 table leaves, 31537 cases, 31 from cases.json; 1 events produced only with route data; 22589 ms)
  warning   NO CASE Gate/Passes/ApplyFixes: fixed: no case makes its rule hold (when outputs.event == "fixed" && has(outputs.head) && trim(outputs.head) != "" && has(outputs.ci) && trim(outputs.ci) != "" &); it reads outputs.head, outputs.ci, outputs.fixedNow, params.headSha together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Gate/Judge: no output of its agent takes fixDecided (schema-minimal, its stand-in rows, built from its rule))
  unreached Gate/Passes/Judge: rule 2 (fixDecided) never holds in 3489 cases
  unreached Gate/Passes/Judge: rule 3 (criticalStillOpen) never holds in 3489 cases
  unreached Gate/Passes/Judge: rule 4 (reverifyDecided) never holds in 3489 cases
  unreached Gate/Passes/ApplyFixes: rule 1 (fixed) never holds in 3270 cases
  unreached Release/Publishing/WaitPublish: rule 2 (noTrustedPublisher) never holds in 351 cases
  paths-needed: 68 crossings, 38 covered, 30 no path checks; keep 3 of 25 paths: mark-ticket-labelled, real-release-first-publish-all-known, release-confirm-versions-revise
  NEEDED      FollowUp: var noteUrl (WriteNote → LinkNote): no path checks it where it is used
  NEEDED      FollowUp: parameter issues of Lane (RunLanes → Lane/WriteLanePrompt, Lane/PickIssue, Lane/GateIssue, Lane/BranchState, Lane/AskBranch): no path checks it where it is used
  NEEDED      FollowUp: parameter checkout of Lane (RunLanes → Lane/WriteLanePrompt, Lane/GateIssue): no path checks it where it is used
  NEEDED      FollowUp: parameter deferredBugs of Lane (RunLanes → Lane/WriteLanePrompt): no path checks it where it is used
  NEEDED      FollowUp: parameter brief of Lane (RunLanes → Lane/WriteLanePrompt): no path checks it where it is used
  NEEDED      FollowUp: parameter sessionBranch of Lane (RunLanes → Lane/WriteLanePrompt): no path checks it where it is used
  NEEDED      FollowUp: parameter workspace of Lane (RunLanes → Lane/GateIssue): no path checks it where it is used
  NEEDED      FollowUp: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      FollowUp: parameter release of Release (ReleaseLayer → Release/FirstPublish): no path checks it where it is used
  NEEDED      FollowUp: parameter brief of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      FollowUp: parameter workspace of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
  NEEDED      FollowUp: parameter lowerRepos of Release (ReleaseLayer → Release/TakeLowerReleases): no path checks it where it is used
  NEEDED      Gate: var gateFiled (BriefReviewer, Review, ApplyFixes, BriefReviewerStopped → Review, ApplyFixes, PublishCleared, PublishWaiting): no path checks it where it is used
  NEEDED      Gate: var fixedFindings (BriefReviewer, ApplyFixes, BriefReviewerStopped → ApplyFixes, PublishCleared, PublishWaiting): no path checks it where it is used
  NEEDED      Gate: var decision (Judge → RouteVerdict): no path checks it where it is used
  NEEDED      Gate: file verdict.md (Judge → Review, ApplyFixes, JudgeStopped, PublishCleared): no path checks it where it is used
  NEEDED      Lane: var tried (WriteLanePrompt, PickIssue → PickIssue, BranchState, AskBranch, MarkRest): no path checks it where it is used
  NEEDED      Lane: var usedBranches (WriteLanePrompt, AskBranch → AskBranch): no path checks it where it is used
  NEEDED      Lane: var leftBehind (WriteLanePrompt, PickIssue, ResolveIssue, GateIssue, MergeIssue, ResolveIssueStopped, GateIssueChildFailed, MergeIssueStopped → LaneResult): no path checks it where it is used
  NEEDED      Lane: var branchBlocked (WriteLanePrompt, ResolveIssue, GateIssue, MergeIssue, ResolveIssueStopped, GateIssueChildFailed, MergeIssueStopped, AskBranch → BranchState): no path checks it where it is used
  NEEDED      Lane: var humanSteps (PickIssue, ResolveIssue, GateIssue, MergeIssue, ResolveIssueStopped, GateIssueChildFailed, MergeIssueStopped, AskBranch → MarkIssue, MarkRest): no path checks it where it is used
  NEEDED      Lane: var headSha (ResolveIssue → GateIssue): no path checks it where it is used
  NEEDED      Lane: parameter key of Gate (GateIssue → Gate/PublishCleared, Gate/PublishWaiting): no path checks it where it is used
  NEEDED      Lane: parameter pr of Gate (GateIssue → Gate/PublishWaiting): no path checks it where it is used
  NEEDED      Lane: parameter ticket of Gate (GateIssue → Gate/PublishWaiting): no path checks it where it is used
  NEEDED      Release: var versionHead (FindVersionPr → GateVersion): no path checks it where it is used
  NEEDED      Release: var newPackages (FindVersionPr → FirstPublish): no path checks it where it is used
  NEEDED      Release: parameter key of Gate (GateVersion → Gate/PublishCleared, Gate/PublishWaiting): no path checks it where it is used
  NEEDED      Release: parameter pr of Gate (GateVersion → Gate/PublishWaiting): no path checks it where it is used
  NEEDED      Release: parameter ticket of Gate (GateVersion → Gate/PublishWaiting): no path checks it where it is used
  branches: 20 decision branches, 10 taken by a path
  BRANCH      FollowUp/NextLayer:layerLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      FollowUp/WaitingLeft:listEmpty: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/RouteVerdict:passNeeded: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/RouteVerdict:gatePassed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/PickIssue:dependentLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/BranchState:noneLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/BranchState:blocked: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/BranchState:branchFree: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/LaneResult:leftWaiting: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/FirstPublish:brandNew: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
(the paths, run all the same with CHECK_LAYERS=0:)
PASS       claim-check-failed-waiting-on-human (waitingOnHuman)
PASS       claim-failed-waiting-on-human (waitingOnHuman)
PASS       claim-nothing-to-do (nothingToDo)
PASS       collect-check-failed-waiting-on-human (waitingOnHuman)
PASS       collect-failed-waiting-on-human (waitingOnHuman)
PASS       draft-checkpoint-failed-waiting-on-human (waitingOnHuman)
PASS       draft-checkpoint-stopped-find-version-pr-waiting-on-human (waitingOnHuman)
PASS       draft-checkpoint-stopped-waiting-on-human (waitingOnHuman)
PASS       mark-ticket-failed (waitingOnHuman)
PASS       mark-ticket-labelled (waitingOnHuman)
PASS       mark-ticket-revised (waitingOnHuman)
PASS       mark-ticket-stopped (waitingOnHuman)
PASS       mark-ticket-wayfinder-commented (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       prepare-failed-waiting-on-human (waitingOnHuman)
PASS       prepare-stopped-waiting-on-human (waitingOnHuman)
PASS       release-confirm-versions-revise (resolved)
PASS       release-find-version-pr-no-version-pr (resolved)
PASS       release-first-publish-all-known (resolved)
PASS       release-merge-version-revise (resolved)
PASS       release-wait-publish-revise (resolved)
PASS       waiting-on-human (waitingOnHuman)
PASS       write-lane-brief-failed-waiting-on-human (waitingOnHuman)
PASS       write-lane-brief-stopped-waiting-on-human (waitingOnHuman)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   FollowUp/NextLayer: no generated path sends layerLeft (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   FollowUp/WriteNote: no generated path sends noteCommitted (a path made for it stops: DraftCheckpoint sends revise, not drafted): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 24 more: FollowUp/LinkNote (no generated path sends linked); FollowUp/WaitingLeft (no generated path sends listEmpty); FollowUp/PostCheckpointStopped (no generated path sends postCheckpointStopped); FollowUp/WriteNoteStopped (no generated path sends writeNoteStopped); FollowUp/LinkNoteStopped (no generated path sends linkNoteStopped); Gate/Judge (no generated path sends fixDecided, criticalStillOpen, reverifyDecided); Gate/ApplyFixes (no generated path sends fixed, notFixed); Gate/RouteVerdict (no generated path sends passNeeded); Gate/BriefReviewerStopped (no generated path sends briefReviewerStopped); Gate/ReviewStopped (no generated path sends reviewStopped); Gate/JudgeStopped (no generated path sends judgeStopped); Gate/ApplyFixesStopped (no generated path sends applyFixesStopped); Gate/MarkWaitingStopped (no generated path sends markWaitingStopped); Release/FindVersionPr (no generated path sends versionNotReady, lowerUnpublished); Release/FirstPublish (no generated path sends brandNew); Release/MergeVersion (no generated path sends versionHeld); Release/WaitPublish (no generated path sends noTrustedPublisher, publishFailed); Release/ConfirmVersions (no generated path sends versionsMissing); Release/CommentWaiting (no generated path sends commented); Release/FindVersionPrStopped (no generated path sends findVersionPrStopped); Release/MergeVersionStopped (no generated path sends mergeVersionStopped); Release/WaitPublishStopped (no generated path sends waitPublishStopped); Release/ConfirmVersionsStopped (no generated path sends confirmVersionsStopped); Release/CommentWaitingStopped (no generated path sends commentWaitingStopped)
COVER   Lane/PickIssue: no generated path sends dependentLeft (a path made for it stops: RunLanes: Lane never sends PickIssue:dependentLeft ( > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:marked > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/ResolveIssue: no generated path sends needsHuman, needsLowerLayer (needsHuman: a path made for it stops: RunLanes: Lane never sends ResolveIssue:needsHuman; needsLowerLayer: a path made for it stops: RunLanes: Lane never sends ResolveIssue:needsLowerLayer): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/MergeIssue: no generated path sends notMerged (a path made for it stops: RunLanes: Lane never sends MergeIssue:notMerged): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/MarkIssue: no generated path sends marked (a path made for it stops: RunLanes: Lane never sends MarkIssue:marked (eMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:failed > MergeIssueStopped:mergeIssueStopped > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/BranchState: no generated path sends noneLeft, blocked, branchFree (noneLeft: a path made for it stops: RunLanes: Lane never sends BranchState:noneLeft (Made > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting); blocked: a path made for it stops: RunLanes: Lane never sends BranchState:blocked; branchFree: a path made for it stops: RunLanes: Lane never sends BranchState:branchFree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/AskBranch: no generated path sends branchNamed (a path made for it stops: RunLanes: Lane never sends AskBranch:branchNamed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/MarkRest: no generated path sends restMarked (a path made for it stops: RunLanes: Lane never sends MarkRest:restMarked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/LaneResult: no generated path sends leftWaiting (a path made for it stops: RunLanes: Lane never sends LaneResult:leftWaiting (nceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issuesDone > PublishLane:laneWritten > LaneResult ends allMerged)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/ResolveIssueStopped: no generated path sends resolveIssueStopped (a path made for it stops: RunLanes: Lane never sends ResolveIssueStopped:resolveIssueStopped): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/GateIssueChildFailed: no generated path sends gateIssueChildFailed (a path made for it stops: RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/MergeIssueStopped: no generated path sends mergeIssueStopped (a path made for it stops: RunLanes: Lane never sends MergeIssueStopped:mergeIssueStopped): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/MarkIssueStopped: no generated path sends markIssueStopped (a path made for it stops: RunLanes: Lane never sends MarkIssueStopped:markIssueStopped (leared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/MarkRestStopped: no generated path sends markRestStopped (a path made for it stops: RunLanes: Lane never sends MarkRestStopped:markRestStopped): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Release/GateVersionChildFailed: no generated path sends gateVersionChildFailed (a path made for it stops: ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   FollowUp/Collect: noneWorkable → the end nothingToDo: sent as nothingToDo
EVENT   FollowUp/Claim: noneClaimed → the end nothingToDo: sent as nothingToDo
EVENT   FollowUp/Settle: leftToHuman → the end waitingOnHuman: sent as waitingOnHuman
EVENT   FollowUp/Settle: allSettled → the end resolved: sent as resolved
EVENT   Lane/LaneResult: issueLeftBehind → the end leftWaiting: sent as leftWaiting
EVENT   Lane/LaneResult: noneLeftBehind → the end allMerged: sent as allMerged
EVENT   Gate/PublishCleared: clearanceWritten → the end cleared: sent as cleared
EVENT   Gate/PublishWaiting: waitingWritten → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Release/PublishReleased: releasedWritten → the end released: sent as released
EVENT   Release/PublishWaiting: waitingWritten → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Release/PublishNothing: nothingWritten → the end nothingToRelease: sent as nothingToRelease
```

## Findings

- untested `cover:FollowUp/NextLayer`: no generated path sends layerLeft (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:FollowUp/WriteNote`: no generated path sends noteCommitted (a path made for it stops: DraftCheckpoint sends revise, not drafted): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 24 more: FollowUp/LinkNote (no generated path sends linked); FollowUp/WaitingLeft (no generated path sends listEmpty); FollowUp/PostCheckpointStopped (no generated path sends postCheckpointStopped); FollowUp/WriteNoteStopped (no generated path sends writeNoteStopped); FollowUp/LinkNoteStopped (no generated path sends linkNoteStopped); Gate/Judge (no generated path sends fixDecided, criticalStillOpen, reverifyDecided); Gate/ApplyFixes (no generated path sends fixed, notFixed); Gate/RouteVerdict (no generated path sends passNeeded); Gate/BriefReviewerStopped (no generated path sends briefReviewerStopped); Gate/ReviewStopped (no generated path sends reviewStopped); Gate/JudgeStopped (no generated path sends judgeStopped); Gate/ApplyFixesStopped (no generated path sends applyFixesStopped); Gate/MarkWaitingStopped (no generated path sends markWaitingStopped); Release/FindVersionPr (no generated path sends versionNotReady, lowerUnpublished); Release/FirstPublish (no generated path sends brandNew); Release/MergeVersion (no generated path sends versionHeld); Release/WaitPublish (no generated path sends noTrustedPublisher, publishFailed); Release/ConfirmVersions (no generated path sends versionsMissing); Release/CommentWaiting (no generated path sends commented); Release/FindVersionPrStopped (no generated path sends findVersionPrStopped); Release/MergeVersionStopped (no generated path sends mergeVersionStopped); Release/WaitPublishStopped (no generated path sends waitPublishStopped); Release/ConfirmVersionsStopped (no generated path sends confirmVersionsStopped); Release/CommentWaitingStopped (no generated path sends commentWaitingStopped)
- untested `cover:Lane/PickIssue`: no generated path sends dependentLeft (a path made for it stops: RunLanes: Lane never sends PickIssue:dependentLeft ( > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:marked > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/ResolveIssue`: no generated path sends needsHuman, needsLowerLayer (needsHuman: a path made for it stops: RunLanes: Lane never sends ResolveIssue:needsHuman; needsLowerLayer: a path made for it stops: RunLanes: Lane never sends ResolveIssue:needsLowerLayer): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/MergeIssue`: no generated path sends notMerged (a path made for it stops: RunLanes: Lane never sends MergeIssue:notMerged): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/MarkIssue`: no generated path sends marked (a path made for it stops: RunLanes: Lane never sends MarkIssue:marked (eMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:failed > MergeIssueStopped:mergeIssueStopped > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/BranchState`: no generated path sends noneLeft, blocked, branchFree (noneLeft: a path made for it stops: RunLanes: Lane never sends BranchState:noneLeft (Made > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting); blocked: a path made for it stops: RunLanes: Lane never sends BranchState:blocked; branchFree: a path made for it stops: RunLanes: Lane never sends BranchState:branchFree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/AskBranch`: no generated path sends branchNamed (a path made for it stops: RunLanes: Lane never sends AskBranch:branchNamed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/MarkRest`: no generated path sends restMarked (a path made for it stops: RunLanes: Lane never sends MarkRest:restMarked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/LaneResult`: no generated path sends leftWaiting (a path made for it stops: RunLanes: Lane never sends LaneResult:leftWaiting (nceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issuesDone > PublishLane:laneWritten > LaneResult ends allMerged)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/ResolveIssueStopped`: no generated path sends resolveIssueStopped (a path made for it stops: RunLanes: Lane never sends ResolveIssueStopped:resolveIssueStopped): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/GateIssueChildFailed`: no generated path sends gateIssueChildFailed (a path made for it stops: RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/MergeIssueStopped`: no generated path sends mergeIssueStopped (a path made for it stops: RunLanes: Lane never sends MergeIssueStopped:mergeIssueStopped): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/MarkIssueStopped`: no generated path sends markIssueStopped (a path made for it stops: RunLanes: Lane never sends MarkIssueStopped:markIssueStopped (leared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting)): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/MarkRestStopped`: no generated path sends markRestStopped (a path made for it stops: RunLanes: Lane never sends MarkRestStopped:markRestStopped): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Release/GateVersionChildFailed`: no generated path sends gateVersionChildFailed (a path made for it stops: ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `rule-no-case:Gate/Passes/Judge`: fixDecided: no case makes its rule hold (when outputs.event == "fixDecided" && "verdict.md" in files && files["verdict.md"] != "" && hasHeading(files["verdict.md"], "); it reads files["verdict.md"], outputs.decision together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/Judge: no output of its agent takes fixDecided (schema-minimal, its stand-in rows, built from its rule))
- untested `rule-no-case:Gate/Passes/Judge`: criticalStillOpen: no case makes its rule hold (when outputs.event == "reverifyDecided" && "verdict.md" in files && files["verdict.md"] != "" && hasHeading(files["verdict.md); it reads files["verdict.md"], outputs.decision, vars.reverifications together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/Judge: no output of its agent takes criticalStillOpen (schema-minimal, its stand-in rows, built from its rule))
- untested `rule-no-case:Gate/Passes/Judge`: reverifyDecided: no case makes its rule hold (when outputs.event == "reverifyDecided" && "verdict.md" in files && files["verdict.md"] != "" && hasHeading(files["verdict.md); it reads files["verdict.md"], outputs.decision, vars.reverifications together: give a case in processes/cases.json, or fix the rule; nor with the data its witness route leaves (Gate/Judge: no output of its agent takes reverifyDecided (schema-minimal, its stand-in rows, built from its rule))
- untested `rule-no-case:Release/Publishing/WaitPublish`: noTrustedPublisher: no case makes its rule hold (when outputs.event == "noTrustedPublisher" && has(outputs.releaseSteps) && trim(outputs.releaseSteps) != "" && (outputs.relea); nor with the data its witness route leaves (Release/WaitPublish: no output of its agent takes noTrustedPublisher (schema-minimal, its stand-in rows, built from its rule))
- unchecked `needed:FollowUp`: var noteUrl (WriteNote → LinkNote): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter issues of Lane (RunLanes → Lane/WriteLanePrompt, Lane/PickIssue, Lane/GateIssue, Lane/BranchState, Lane/AskBranch): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter checkout of Lane (RunLanes → Lane/WriteLanePrompt, Lane/GateIssue): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter deferredBugs of Lane (RunLanes → Lane/WriteLanePrompt): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter brief of Lane (RunLanes → Lane/WriteLanePrompt): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter sessionBranch of Lane (RunLanes → Lane/WriteLanePrompt): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter workspace of Lane (RunLanes → Lane/GateIssue): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter checkout of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter release of Release (ReleaseLayer → Release/FirstPublish): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter brief of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter workspace of Release (ReleaseLayer → Release/GateVersion): no path checks it where it is used
- unchecked `needed:FollowUp`: parameter lowerRepos of Release (ReleaseLayer → Release/TakeLowerReleases): no path checks it where it is used
- unchecked `needed:Gate`: var gateFiled (BriefReviewer, Review, ApplyFixes, BriefReviewerStopped → Review, ApplyFixes, PublishCleared, PublishWaiting): no path checks it where it is used
- unchecked `needed:Gate`: var fixedFindings (BriefReviewer, ApplyFixes, BriefReviewerStopped → ApplyFixes, PublishCleared, PublishWaiting): no path checks it where it is used
- unchecked `needed:Gate`: var decision (Judge → RouteVerdict): no path checks it where it is used
- unchecked `needed:Gate`: file verdict.md (Judge → Review, ApplyFixes, JudgeStopped, PublishCleared): no path checks it where it is used
- unchecked `needed:Lane`: var tried (WriteLanePrompt, PickIssue → PickIssue, BranchState, AskBranch, MarkRest): no path checks it where it is used
- unchecked `needed:Lane`: var usedBranches (WriteLanePrompt, AskBranch → AskBranch): no path checks it where it is used
- unchecked `needed:Lane`: var leftBehind (WriteLanePrompt, PickIssue, ResolveIssue, GateIssue, MergeIssue, ResolveIssueStopped, GateIssueChildFailed, MergeIssueStopped → LaneResult): no path checks it where it is used
- unchecked `needed:Lane`: var branchBlocked (WriteLanePrompt, ResolveIssue, GateIssue, MergeIssue, ResolveIssueStopped, GateIssueChildFailed, MergeIssueStopped, AskBranch → BranchState): no path checks it where it is used
- unchecked `needed:Lane`: var humanSteps (PickIssue, ResolveIssue, GateIssue, MergeIssue, ResolveIssueStopped, GateIssueChildFailed, MergeIssueStopped, AskBranch → MarkIssue, MarkRest): no path checks it where it is used
- unchecked `needed:Lane`: var headSha (ResolveIssue → GateIssue): no path checks it where it is used
- unchecked `needed:Lane`: parameter key of Gate (GateIssue → Gate/PublishCleared, Gate/PublishWaiting): no path checks it where it is used
- unchecked `needed:Lane`: parameter pr of Gate (GateIssue → Gate/PublishWaiting): no path checks it where it is used
- unchecked `needed:Lane`: parameter ticket of Gate (GateIssue → Gate/PublishWaiting): no path checks it where it is used
- unchecked `needed:Release`: var versionHead (FindVersionPr → GateVersion): no path checks it where it is used
- unchecked `needed:Release`: var newPackages (FindVersionPr → FirstPublish): no path checks it where it is used
- unchecked `needed:Release`: parameter key of Gate (GateVersion → Gate/PublishCleared, Gate/PublishWaiting): no path checks it where it is used
- unchecked `needed:Release`: parameter pr of Gate (GateVersion → Gate/PublishWaiting): no path checks it where it is used
- unchecked `needed:Release`: parameter ticket of Gate (GateVersion → Gate/PublishWaiting): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `mark-ticket-labelled` | `waitingOnHuman` | `MarkTicket` sends `labelled` back to `Report` once |
| `mark-ticket-wayfinder-commented` | `waitingOnHuman` | `MarkTicket` sends `wayfinderCommented` back to `Report` once |
| `mark-ticket-stopped` | `waitingOnHuman` | `MarkTicketStopped` sends `markTicketStopped` back to `Report` once |
| `mark-ticket-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `MarkTicket` |
| `claim-nothing-to-do` | `nothingToDo` | `Claim` sends `nothingToDo` |
| `mark-ticket-failed` | `waitingOnHuman` | `MarkTicket` sends `failed` |
| `release-find-version-pr-no-version-pr` | `resolved` | one Release: `FindVersionPr` sends `noVersionPr`, on the route of `resolved` |
| `release-first-publish-all-known` | `resolved` | one Release: `FirstPublish` sends `allKnown`, on the route of `resolved` |
| `release-merge-version-revise` | `resolved` | one Release: the check sends `MergeVersion`'s malformed answer back once, on the route of `resolved` |
| `release-wait-publish-revise` | `resolved` | one Release: the check sends `WaitPublish`'s malformed answer back once, on the route of `resolved` |
| `release-confirm-versions-revise` | `resolved` | one Release: the check sends `ConfirmVersions`'s malformed answer back once, on the route of `resolved` |
| `prepare-stopped-waiting-on-human` | `waitingOnHuman` | `PrepareStopped` sends `prepareStopped` back to `Report` once; there `Settle` sends `waitingOnHuman` |
| `write-lane-brief-stopped-waiting-on-human` | `waitingOnHuman` | `WriteLaneBriefStopped` sends `writeLaneBriefStopped` back to `Report` once; there `Settle` sends `waitingOnHuman` |
| `draft-checkpoint-stopped-waiting-on-human` | `waitingOnHuman` | `DraftCheckpointStopped` sends `draftCheckpointStopped` back to `Report` once; there `Settle` sends `waitingOnHuman` |
| `collect-check-failed-waiting-on-human` | `waitingOnHuman` | `Collect` sends `checkFailed`; there `Settle` sends `waitingOnHuman` |
| `collect-failed-waiting-on-human` | `waitingOnHuman` | `Collect` sends `failed`; there `Settle` sends `waitingOnHuman` |
| `claim-check-failed-waiting-on-human` | `waitingOnHuman` | `Claim` sends `checkFailed`; there `Settle` sends `waitingOnHuman` |
| `claim-failed-waiting-on-human` | `waitingOnHuman` | `Claim` sends `failed`; there `Settle` sends `waitingOnHuman` |
| `prepare-failed-waiting-on-human` | `waitingOnHuman` | `Prepare` sends `failed`; there `Settle` sends `waitingOnHuman` |
| `write-lane-brief-failed-waiting-on-human` | `waitingOnHuman` | `WriteLaneBrief` sends `failed`; there `Settle` sends `waitingOnHuman` |
| `draft-checkpoint-failed-waiting-on-human` | `waitingOnHuman` | `DraftCheckpoint` sends `failed`; there `Settle` sends `waitingOnHuman` |
| `draft-checkpoint-stopped-find-version-pr-waiting-on-human` | `waitingOnHuman` | `DraftCheckpointStopped` sends `draftCheckpointStopped` back to `Report` once; a child sends `noVersionPr` at `FindVersionPr`; there `Settle` sends `waitingOnHuman` |

Notes:
- no writer of waiting before it is read
- path resolved dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path link-note-linked dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path post-checkpoint-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path write-note-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path link-note-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path collect-revised dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path post-checkpoint-revised dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path link-note-revised dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path run-lanes-lanes-left dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path post-checkpoint-failed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path write-note-failed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path link-note-failed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-resolve-issue-needs-human-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssue:needsHuman)
- path lane-resolve-issue-needs-human-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssue:needsHuman)
- path lane-resolve-issue-needs-lower-layer-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssue:needsLowerLayer)
- path lane-resolve-issue-needs-lower-layer-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssue:needsLowerLayer)
- path lane-merge-issue-not-merged-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssue:notMerged)
- path lane-merge-issue-not-merged-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssue:notMerged)
- path lane-branch-state-branch-free-twice dropped: not realizable by the generated data (RunLanes: Lane never sends BranchState:branchFree)
- path lane-branch-state-branch-free-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends BranchState:branchFree)
- path lane-ask-branch-branch-named-twice dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-branch-named-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-resolve-issue-stopped-resolve-issue-stopped-twice dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssueStopped:resolveIssueStopped)
- path lane-resolve-issue-stopped-resolve-issue-stopped-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssueStopped:resolveIssueStopped)
- path lane-gate-issue-child-failed-gate-issue-child-failed-twice dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-gate-issue-child-failed-gate-issue-child-failed-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-merge-issue-stopped-merge-issue-stopped-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssueStopped:mergeIssueStopped)
- path lane-merge-issue-stopped-merge-issue-stopped-twice-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssueStopped:mergeIssueStopped)
- path lane-mark-issue-stopped-mark-issue-stopped-twice dropped: not realizable by the generated data (RunLanes: Lane never sends MarkIssueStopped:markIssueStopped (leared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-mark-issue-stopped-mark-issue-stopped-twice-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-pick-issue-dependent-left dropped: not realizable by the generated data (RunLanes: Lane never sends PickIssue:dependentLeft ( > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:marked > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-pick-issue-dependent-left-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-resolve-issue-needs-human dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssue:needsHuman (ssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:needsHuman > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-resolve-issue-needs-human-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-resolve-issue-needs-lower-layer dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssue:needsLowerLayer (issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:needsLowerLayer > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-resolve-issue-needs-lower-layer-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-merge-issue-not-merged dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssue:notMerged (ce:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-merge-issue-not-merged-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-mark-issue-marked dropped: not realizable by the generated data (RunLanes: Lane never sends MarkIssue:marked (eMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:failed > MergeIssueStopped:mergeIssueStopped > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-mark-issue-marked-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-branch-state-none-left dropped: not realizable by the generated data (RunLanes: Lane never sends BranchState:noneLeft (Made > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-branch-state-none-left-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-branch-state-blocked dropped: not realizable by the generated data (RunLanes: Lane never sends BranchState:blocked)
- path lane-branch-state-blocked-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends BranchState:blocked)
- path lane-branch-state-branch-free dropped: not realizable by the generated data (RunLanes: Lane never sends BranchState:branchFree (leared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:branchFree > PickIssue:dependentLeft > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-branch-state-branch-free-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-ask-branch-branch-named dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-branch-named-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:branchNamed)
- path lane-ask-branch-no-branch dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:noBranch)
- path lane-ask-branch-no-branch-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends AskBranch:noBranch)
- path lane-mark-rest-rest-marked dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:restMarked)
- path lane-mark-rest-rest-marked-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:restMarked)
- path lane-lane-result-left-waiting dropped: not realizable by the generated data (RunLanes: Lane never sends LaneResult:leftWaiting (nceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issuesDone > PublishLane:laneWritten > LaneResult ends allMerged))
- path lane-lane-result-left-waiting-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-resolve-issue-stopped-resolve-issue-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends ResolveIssueStopped:resolveIssueStopped (estReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:failed > ResolveIssueStopped:resolveIssueStopped > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-resolve-issue-stopped-resolve-issue-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-gate-issue-child-failed-gate-issue-child-failed dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-gate-issue-child-failed-gate-issue-child-failed-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends GateIssueChildFailed:gateIssueChildFailed)
- path lane-merge-issue-stopped-merge-issue-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends MergeIssueStopped:mergeIssueStopped (eMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:failed > MergeIssueStopped:mergeIssueStopped > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-merge-issue-stopped-merge-issue-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-mark-issue-stopped-mark-issue-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends MarkIssueStopped:markIssueStopped (Made > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:notMerged > MarkIssue:failed > MarkIssueStopped:markIssueStopped > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-mark-issue-stopped-mark-issue-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-mark-rest-stopped-mark-rest-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRestStopped:markRestStopped)
- path lane-mark-rest-stopped-mark-rest-stopped-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRestStopped:markRestStopped)
- path lane-resolve-issue-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-resolve-issue-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-merge-issue-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-merge-issue-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-mark-issue-revise dropped: not realizable by the generated data (RunLanes: Lane never sends MarkIssue:revise (ed:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:failed > MergeIssueStopped:mergeIssueStopped > MarkIssue:revise > MarkIssue:marked > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path lane-mark-issue-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path lane-mark-rest-revise dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:revise)
- path lane-mark-rest-revise-elsewhere dropped: not realizable by the generated data (RunLanes: Lane never sends MarkRest:revise)
- path gate-judge-critical-still-open dropped: not realizable by the generated data (RunLanes: Lane never sends Judge:criticalStillOpen (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-judge-critical-still-open-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-reverify-decided-twice dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-reverify-decided-twice-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-reverify-decided-twice-left dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-reverify-decided-twice-left-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-fixed-twice dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-fixed-twice-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-route-verdict-pass-needed-twice dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-route-verdict-pass-needed-twice-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-fix-decided dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-fix-decided-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-fixed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-fixed-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-not-fixed dropped: not realizable by the generated data (RunLanes: Lane never sends ApplyFixes:notFixed (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-apply-fixes-not-fixed-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-route-verdict-pass-needed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-route-verdict-pass-needed-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-brief-reviewer-stopped-brief-reviewer-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends BriefReviewerStopped:briefReviewerStopped (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-brief-reviewer-stopped-brief-reviewer-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-review-stopped-review-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends ReviewStopped:reviewStopped (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-review-stopped-review-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-stopped-judge-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends JudgeStopped:judgeStopped (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-judge-stopped-judge-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-stopped-apply-fixes-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends ApplyFixesStopped:applyFixesStopped (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-apply-fixes-stopped-apply-fixes-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-mark-waiting-stopped-mark-waiting-stopped dropped: not realizable by the generated data (RunLanes: Lane never sends MarkWaitingStopped:markWaitingStopped (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-mark-waiting-stopped-mark-waiting-stopped-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-brief-reviewer-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-brief-reviewer-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-review-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-review-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-mark-waiting-revise dropped: not realizable by the generated data (RunLanes: Lane never sends MarkWaiting:revise (ueLeft > ResolveIssue:pullRequestReady > GateIssue:gateCleared > TakeClearance:clearanceTaken > MergeIssue:mergeMade > PublishMerged:mergedWritten > PickIssue:issueLeft > ResolveIssue:pullRequestReady > GateIssue:leftOpen > BranchState:noneLeft > PublishLane:laneWritten > LaneResult ends leftWaiting))
- path gate-mark-waiting-revise-elsewhere dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-find-version-pr-version-not-ready dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-find-version-pr-lower-unpublished dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-first-publish-brand-new dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-merge-version-version-held dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-wait-publish-no-trusted-publisher dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-wait-publish-publish-failed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-confirm-versions-versions-missing dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-comment-waiting-commented dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-find-version-pr-stopped-find-version-pr-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-gate-version-child-failed-gate-version-child-failed dropped: not realizable by the generated data (ReleaseLayer: Release never sends GateVersionChildFailed:gateVersionChildFailed)
- path release-merge-version-stopped-merge-version-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-wait-publish-stopped-wait-publish-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-confirm-versions-stopped-confirm-versions-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-comment-waiting-stopped-comment-waiting-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-find-version-pr-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path release-comment-waiting-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-critical-still-open dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-reverify-decided-twice dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-reverify-decided-twice-left dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-fixed-twice dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-route-verdict-pass-needed-twice dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-fix-decided dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-fixed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-not-fixed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-route-verdict-pass-needed dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-brief-reviewer-stopped-brief-reviewer-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-review-stopped-review-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-stopped-judge-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-stopped-apply-fixes-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-mark-waiting-stopped-mark-waiting-stopped dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-brief-reviewer-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-review-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-judge-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-apply-fixes-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path gate-mark-waiting-revise dropped: not realizable by the generated data (DraftCheckpoint sends revise, not drafted)
- path run-lanes-lanes-left-none dropped: not realizable by the generated data (ReleaseLayer: Release has no end outside the join)
- path draft-checkpoint-failed-find-version-pr dropped: not realizable by the generated data (Settle sends waitingOnHuman, not resolved)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Does "at most three passes" count the first review? | Yes: the first review counts, so one review and at most two re-verifications. The text ('at most three passes', 'still open after three passes') does not clearly say either way; if docs/process/merging.md defines a pass differently, that definition wins. I accept this reading because it is the stricter one, and a critical finding still open after it goes to the human. | assume | Gate's loop reverifications (bound 2, exhausted criticalStillOpen to MarkWaiting); Judge's brief; a departure for a wider definition |
| `layerBlocked` | When a lower layer's release waits on the human, do the higher layers still release? | Yes: higher layers go on, and the report names what waits. The exception is a higher-layer release that depends on the unpublished lower-layer change: it waits too, and is reported as waiting. This is practice; the text only says 'lower layers merge and release first' and, for a missing trusted publisher, that the job 'holds back that package's dependents too'. | assume | FollowUp/NextLayer goes on whatever a layer came to; Release/TakeLowerReleases and FindVersionPr.lowerUnpublished hold back a release that depends on an unpublished one |
| `mergeOrder` | Lanes all start at once, yet lower layers merge first: must a higher lane hold its merges until the lower lanes are merged? | No: issues merge as they pass the gate, and releases go layer by layer, because the text starts one lane per repository 'all at once' and a decided merge goes straight on ('the lane posts the record, merges'). As practice, a pull request that cannot pass CI or work without a lower layer's change still waits for that change. | assume | FollowUp/RunLanes starts every lane at once, Lane/MergeIssue merges on clearance, ReleaseLayer goes layer by layer; ResolveIssue.needsLowerLayer for a change that needs a lower layer's |
| `noRootTicket` | When the human named only a list of issues, where does the hand-off go? | Only into the report to the human; do not create a root ticket. Each waiting issue still carries its own 'Waiting on human' comment, and the text requires a handoff note only 'when the issues can't hold what is left'. | assume | FollowUp/TicketKnown.noTicket goes to Report; Lane/MarkIssue, Lane/MarkRest and Gate/MarkWaiting comment on each waiting issue |
| `noBranch` | What happens to the rest of a lane when the human gives no other branch name? | The rest of the lane is not started and is reported as waiting on human, with the open pull request and the need for another branch name as the steps. The other lanes and the hand-off are not held up, since each issue ends 'merged and closed' or 'waiting on human'. | assume | Lane/AskBranch.noBranch, then MarkRest and PublishLane; the lane ends leftWaiting and FollowUp goes on |
| `laneStuck` | When a lane finds an issue only the human can settle and has no pull request open, does it go on with its next issue? | Yes: the issue is marked waiting on human with the exact steps, and the lane goes on. The text stops a lane because 'A pull request left open blocks the branch', and here none is open. As practice, any later issue that builds on the stuck one waits with it. | fact | Lane/ResolveIssue.needsHuman, MarkIssue, BranchState.branchFree; PickIssue.dependentLeft leaves an issue that builds on a stuck one waiting with it |

## Outside systems and their fakes

- github: The repositories, their issues, pull requests and CI, reached with gh and git. Fake: a git repository in `fixtures/workspace/core`, `fixtures/workspace/app`, made by `fixtures/setup.sh`; agents reach it through the start parameter `workspace`.
- npm: The npm registry that serves the released packages. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- A lane of more than about seven issues is not split into batches: The split keeps one agent's context small; here every issue is its own agent call with a fresh context, one after the other, so no agent holds more than one issue. The release comes once, after the lane's last issue. (source: "Split a lane of more than about seven issues into sequential batches")
- The reviewer is asked from the start to reproduce the fix through the shipped dependencies, and a fix not reproduced so is judged an open critical finding, instead of a separate request back to the reviewer: A separate request would be a loop the source gives no bound; this way it counts among the three passes. (source: "Ask the reviewer to reproduce the fix through the shipped dependencies")
- The version pull requests are handed back in the release stage, after all lanes are done, not by each lane as it ends: Releases go layer by layer; a lane running beside the others cannot wait for a lower one. (source: "The last batch owns the release")
- A definition of a pass in docs/process/merging.md that allows more than one review and two re-verifications is not followed: The bound is fixed when the library is built; a stricter definition is applied by the judge, a wider one would need the loop's bound changed. (source: "(at most three passes)")
- An issue waiting for a lower layer's release is reported as waiting, not taken up again in the same run: The releases start once every lane has handed back, so a lane waiting for one would never end. (source: "so lower layers merge and release first")
- The path draft-checkpoint-stopped-find-version-pr-waiting-on-human did not end; the model is unchanged for it: The run never reached the branch this path tests. Its log ends at the second step: Claim's stand-in answer is recorded, identical to the one in mark-ticket-failed, mark-ticket-revised and draft-checkpoint-stopped-waiting-on-human, which take claimed 12 to 36 ms later and pass. Here nothing is written after it, and the three stalled runs stopped within 150 ms of each other (13:19:42.885 to 13:19:43.033), so the runner stalled, not the process. Its two parts pass in draft-checkpoint-stopped-waiting-on-human and release-find-version-pr-no-version-pr. Their combination has not been seen to pass: run this path again.
- The path mark-ticket-labelled did not end; the model is unchanged for it: The run never reached the branch this path tests. Its log ends at the second step: Claim's stand-in answer is recorded, identical to the one in mark-ticket-failed, mark-ticket-revised and draft-checkpoint-stopped-waiting-on-human, which take claimed 12 to 36 ms later and pass. Here nothing is written after it, and the three stalled runs stopped within 150 ms of each other (13:19:42.885 to 13:19:43.033), so the runner stalled, not the process. mark-ticket-revised passes through MarkTicket to the same end. This path itself has not been seen to pass: run it again.
- The path mark-ticket-wayfinder-commented did not end; the model is unchanged for it: The run never reached the branch this path tests. Its log ends at the second step: Claim's stand-in answer is recorded, identical to the one in mark-ticket-failed, mark-ticket-revised and draft-checkpoint-stopped-waiting-on-human, which take claimed 12 to 36 ms later and pass. Here nothing is written after it, and the three stalled runs stopped within 150 ms of each other (13:19:42.885 to 13:19:43.033), so the runner stalled, not the process. No other path sends wayfinderCommented, so that branch has not been seen to pass: run this path again.

## Assumptions and ambiguities

- A repository that cannot be prepared stops the run, reported as waiting on human: The source names no way to go on without a repository. (source: "In the cloud, attach it with `add_repo`")
- A repository without a version pull request has nothing to release: The source assumes one; a lane that merged nothing has none. (source: "A lane's last step hands back its repository's version pull request")
- An agent step that cannot work leaves its item waiting on human: Each issue ends merged and closed or waiting on human; no third result is named. (source: "Each one ends **merged and closed**, or **waiting on human**")
- The gate also lets a pull request merge with no fix: The source lists only decisions after a finding; a clean review has none. (source: "When the decision is merge")

## Out of scope

- The skill's front matter: It configures the source's own runtime. (source: "disable-model-invocation: true")
- Why the session and not a lane launches reviewers: It explains the source's own runtime; here the process starts the reviewer. (source: "because lanes have no Agent tool to launch a reviewer")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `FollowUp/Collect` | session | big | high | `collected`, `noneWorkable` |
| `FollowUp/Claim` | session | small | low | `claimed`, `noneClaimed` |
| `FollowUp/Prepare` | session | normal | medium | `prepared` |
| `FollowUp/WriteLaneBrief` | session | normal | medium | `briefWritten` |
| `FollowUp/DraftCheckpoint` | session | normal | medium | `drafted` |
| `FollowUp/PostCheckpoint` | session | small | low | `checkpointed` |
| `FollowUp/WriteNote` | session | normal | medium | `noteNotNeeded`, `noteCommitted` |
| `FollowUp/LinkNote` | session | small | low | `linked` |
| `FollowUp/MarkTicket` | session | small | low | `labelled`, `wayfinderCommented` |
| `Lane/ResolveIssue` | lane | big | high | `pullRequestReady`, `needsHuman`, `needsLowerLayer` |
| `Lane/MergeIssue` | lane | small | medium | `mergeMade`, `notMerged` |
| `Lane/MarkIssue` | lane | small | low | `marked` |
| `Lane/MarkRest` | lane | small | low | `restMarked` |
| `Gate/BriefReviewer` | session | normal | medium | `requested` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `mergeDecided`, `fixDecided`, `reverifyDecided`, `humanDecided` |
| `Gate/ApplyFixes` | lane | big | high | `fixed`, `notFixed` |
| `Gate/MarkWaiting` | lane | small | low | `marked` |
| `Release/FindVersionPr` | lane | normal | medium | `versionReady`, `noVersionPr`, `versionNotReady`, `lowerUnpublished` |
| `Release/MergeVersion` | session | small | medium | `versionMerged`, `versionHeld` |
| `Release/WaitPublish` | session | normal | medium | `jobGreen`, `noTrustedPublisher`, `publishFailed` |
| `Release/ConfirmVersions` | session | small | low | `versionsServed`, `versionsMissing` |
| `Release/CommentWaiting` | session | small | low | `commented` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 5306 lines of JSON; 4 process(es), 75 leaves (23 agent), 84 states with composites;
- library: 97 generated files, 25505 lines; 24 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  actor role_human as human
  participant Release as Release
  participant Release_agent as Release agent
  Note over FollowUp: Collection
  FollowUp->>FollowUp_agent: Collect (request, workspace)
  FollowUp_agent-->>FollowUp: Collect_rounds, acceptedSetAside, currentLayer, lanes, rootTicket, setAside
  FollowUp->>FollowUp_agent: Claim (lanes, sessionBranch, setAside, workspace)
  FollowUp_agent-->>FollowUp: Claim_rounds, acceptedSetAside, claims, lanes, setAside
  Note over FollowUp: again: Collect —failed→ CollectStopped
  Note over FollowUp: again: Claim —failed→ ClaimStopped
  FollowUp->>FollowUp_agent: Prepare (lanes, workspace)
  FollowUp_agent-->>FollowUp: Prepare_rounds, checkouts
  FollowUp->>FollowUp_agent: WriteLaneBrief (lane-brief.md, workspace)
  FollowUp_agent-->>FollowUp: lane-brief.md, WriteLaneBrief_rounds
  loop each item of vars.lanes
    FollowUp->>+Lane: RunLanes spawns Lane (repo, issues, checkout, deferredBugs, brief, sessionBranch, workspace)
      Lane->>Lane_agent: MarkIssue (humanSteps, issueNumber, repo)
      Lane_agent-->>Lane: MarkIssue_rounds, commentUrl
      Note over Lane: IssueWork
      Lane->>Lane_agent: ResolveIssue (lane-prompt.md, branch, checkout, issueNumber, laneFiled, laneWaiting, repo, stuck, workspace)
      Lane_agent-->>Lane: ResolveIssue_rounds, branchBlocked, ci, filedNow, firstTest, headSha, humanSteps, laneFiled, laneWaiting, leftBehind, pr, stuck
      loop each item of [vars.issueNumber]
        Lane->>+Gate: GateIssue spawns Gate (key, repo, checkout, pr, headSha, ticket, notes, brief, workspace)
          Note over Gate: Passes
          Gate->>Gate_agent: BriefReviewer (review-request.md, headSha, notes, pr, repo, ticket, workspace)
          Gate_agent-->>Gate: review-request.md, BriefReviewer_rounds, fixedFindings, gateFiled, head, humanSteps, reviewedHead, stillOpen
          Gate->>Gate_agent: Review (findings.md, review-request.md, verdict.md, gateFiled, head, pr, repo, reviewedHead, workspace)
          Gate_agent-->>Gate: findings.md, Review_rounds, filedNow, gateFiled, reviewedHead
          Gate->>Gate_agent: Judge (findings.md, review-request.md, verdict.md, reverifications, reviewedHead, workspace)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, decision, humanSteps, reverifications, stillOpen
          Gate->>Gate_agent: ApplyFixes (verdict.md, brief, checkout, fixedFindings, gateFiled, headSha, pr, repo)
          Gate_agent-->>Gate: ApplyFixes_rounds, ci, filedNow, fixedFindings, fixedNow, gateFiled, head, humanSteps
          Note over Gate: again: BriefReviewer —failed→ BriefReviewerStopped
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —reverifyDecided→ ApplyFixes
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: RouteVerdict —passNeeded→ Review
          Note over Gate: again: ApplyFixes —fixed→ RouteVerdict
          Note over Gate: again: ApplyFixes —failed→ ApplyFixesStopped
          Gate->>Gate_agent: MarkWaiting (humanSteps, pr, repo, stillOpen, ticket)
          Gate_agent-->>Gate: MarkWaiting_rounds, commentUrl
          Gate->>Shared: PublishCleared writes gate/*/clearance.md
          Gate->>Shared: PublishCleared writes gate/*/fixed.md
          Gate->>Shared: PublishCleared writes gate/*/filed.md
          Gate->>Shared: PublishWaiting writes gate/*/row.md
          Gate->>Shared: PublishWaiting writes gate/*/waiting.md
          Gate->>Shared: PublishWaiting writes gate/*/fixed.md
          Gate->>Shared: PublishWaiting writes gate/*/filed.md
          Note over Gate: again: Passes —humanDecided→ MarkWaiting
          Note over Gate: again: Passes —notFixed→ MarkWaiting
          Note over Gate: again: Passes —briefReviewerStopped→ MarkWaiting
          Note over Gate: again: Passes —reviewStopped→ MarkWaiting
          Note over Gate: again: Passes —judgeStopped→ MarkWaiting
          Note over Gate: again: Passes —applyFixesStopped→ MarkWaiting
          Note over Gate: again: MarkWaiting —failed→ MarkWaitingStopped
          Note over Gate: again: MarkWaitingStopped —markWaitingStopped→ PublishWaiting
        Gate-->>-Lane: cleared | waitingOnHuman (GateIssue joins)
      end
      Shared-->>Lane: TakeClearance reads gate/*-*/clearance.md
      Lane->>Lane_agent: MergeIssue (clearance.md, issueNumber, laneWaiting, pr, repo, stuck)
      Lane_agent-->>Lane: MergeIssue_rounds, branchBlocked, humanSteps, issueState, laneWaiting, leftBehind, mergeCommit, recordUrl, stuck
      Lane->>Shared: PublishMerged writes merged/*-*.md
      Note over Lane: again: ResolveIssue —failed→ ResolveIssueStopped
      Note over Lane: again: MergeIssue —failed→ MergeIssueStopped
      Lane->>Shared: PublishLane writes lanes/*/waiting.md
      Lane->>Shared: PublishLane writes lanes/*/filed.md
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      Lane->>Lane_agent: MarkRest (lane-prompt.md, humanSteps, laneWaiting, repo, tried)
      Lane_agent-->>Lane: MarkRest_rounds, restUrls
      Note over Lane: again: MarkIssue —failed→ MarkIssueStopped
      Note over Lane: again: IssueWork —needsHuman→ MarkIssue
      Note over Lane: again: IssueWork —needsLowerLayer→ MarkIssue
      Note over Lane: again: IssueWork —leftOpen→ BranchState
      Note over Lane: again: IssueWork —notMerged→ MarkIssue
      Note over Lane: again: IssueWork —mergedWritten→ PickIssue
      Note over Lane: again: IssueWork —resolveIssueStopped→ MarkIssue
      Note over Lane: again: IssueWork —gateIssueChildFailed→ MarkIssue
      Note over Lane: again: IssueWork —mergeIssueStopped→ MarkIssue
      Note over Lane: again: BranchState —noneLeft→ PublishLane
      Note over Lane: again: BranchState —branchFree→ PickIssue
      Note over Lane: again: MarkIssueStopped —markIssueStopped→ BranchState
      Note over Lane: again: AskBranch —branchNamed→ PickIssue
      Note over Lane: again: MarkRest —restMarked→ PublishLane
      Note over Lane: again: MarkRest —failed→ MarkRestStopped
      Note over Lane: again: MarkRestStopped —markRestStopped→ PublishLane
    Lane-->>-FollowUp: leftWaiting | allMerged (RunLanes joins)
  end
  loop each item of vars.lanes.filter(l, l.layer == vars.currentLayer)
    FollowUp->>+Release: ReleaseLayer spawns Release (repo, checkout, release, brief, workspace, lowerRepos)
      Shared-->>Release: TakeLowerReleases reads release/*.md
      Release->>Release_agent: FindVersionPr (lower-releases.md, brief, checkout, release, repo)
      Release_agent-->>Release: FindVersionPr_rounds, newPackages, packages, releaseSteps, versionHead, versionPr
      loop each item of [slug(params.repo) + "-version"]
        Release->>+Gate: GateVersion spawns Gate (key, repo, checkout, pr, headSha, ticket, notes, brief, workspace)
          Note over Gate: Passes
          Gate->>Gate_agent: BriefReviewer (review-request.md, headSha, notes, pr, repo, ticket, workspace)
          Gate_agent-->>Gate: review-request.md, BriefReviewer_rounds, fixedFindings, gateFiled, head, humanSteps, reviewedHead, stillOpen
          Gate->>Gate_agent: Review (findings.md, review-request.md, verdict.md, gateFiled, head, pr, repo, reviewedHead, workspace)
          Gate_agent-->>Gate: findings.md, Review_rounds, filedNow, gateFiled, reviewedHead
          Gate->>Gate_agent: Judge (findings.md, review-request.md, verdict.md, reverifications, reviewedHead, workspace)
          Gate_agent-->>Gate: verdict.md, Judge_rounds, decision, humanSteps, reverifications, stillOpen
          Gate->>Gate_agent: ApplyFixes (verdict.md, brief, checkout, fixedFindings, gateFiled, headSha, pr, repo)
          Gate_agent-->>Gate: ApplyFixes_rounds, ci, filedNow, fixedFindings, fixedNow, gateFiled, head, humanSteps
          Note over Gate: again: BriefReviewer —failed→ BriefReviewerStopped
          Note over Gate: again: Review —failed→ ReviewStopped
          Note over Gate: again: Judge —reverifyDecided→ ApplyFixes
          Note over Gate: again: Judge —failed→ JudgeStopped
          Note over Gate: again: RouteVerdict —passNeeded→ Review
          Note over Gate: again: ApplyFixes —fixed→ RouteVerdict
          Note over Gate: again: ApplyFixes —failed→ ApplyFixesStopped
          Gate->>Gate_agent: MarkWaiting (humanSteps, pr, repo, stillOpen, ticket)
          Gate_agent-->>Gate: MarkWaiting_rounds, commentUrl
          Gate->>Shared: PublishCleared writes gate/*/clearance.md
          Gate->>Shared: PublishCleared writes gate/*/fixed.md
          Gate->>Shared: PublishCleared writes gate/*/filed.md
          Gate->>Shared: PublishWaiting writes gate/*/row.md
          Gate->>Shared: PublishWaiting writes gate/*/waiting.md
          Gate->>Shared: PublishWaiting writes gate/*/fixed.md
          Gate->>Shared: PublishWaiting writes gate/*/filed.md
          Note over Gate: again: Passes —humanDecided→ MarkWaiting
          Note over Gate: again: Passes —notFixed→ MarkWaiting
          Note over Gate: again: Passes —briefReviewerStopped→ MarkWaiting
          Note over Gate: again: Passes —reviewStopped→ MarkWaiting
          Note over Gate: again: Passes —judgeStopped→ MarkWaiting
          Note over Gate: again: Passes —applyFixesStopped→ MarkWaiting
          Note over Gate: again: MarkWaiting —failed→ MarkWaitingStopped
          Note over Gate: again: MarkWaitingStopped —markWaitingStopped→ PublishWaiting
        Gate-->>-Release: cleared | waitingOnHuman (GateVersion joins)
      end
      Release->>Shared: PublishNothing writes release/*.md
      Release->>Release_agent: CommentWaiting (releaseSteps, repo, versionPr)
      Release_agent-->>Release: CommentWaiting_rounds, commentUrl
      Shared-->>Release: TakeClearance reads gate/*-version/clearance.md
      Shared-->>Release: PublishWaiting reads gate/*-version/waiting.md
      Release->>Shared: PublishWaiting writes release/*.md
      Note over Release: Publishing
      Release->>Release_agent: MergeVersion (clearance.md, repo, versionPr)
      Release_agent-->>Release: MergeVersion_rounds, mergeCommit, releaseSteps
      Release->>Release_agent: WaitPublish (mergeCommit, packages, release, repo)
      Release_agent-->>Release: WaitPublish_rounds, publishRun, releaseSteps
      Release->>Release_agent: ConfirmVersions (packages)
      Release_agent-->>Release: ConfirmVersions_rounds, releaseSteps, served
      Note over Release: again: MergeVersion —failed→ MergeVersionStopped
      Note over Release: again: WaitPublish —failed→ WaitPublishStopped
      Note over Release: again: ConfirmVersions —failed→ ConfirmVersionsStopped
      Release->>Shared: PublishReleased writes release/*.md
      Note over Release: again: FindVersionPr —lowerUnpublished→ CommentWaiting
      Note over Release: again: FindVersionPr —failed→ FindVersionPrStopped
      Note over Release: again: CommentWaiting —commented→ PublishWaiting
      Note over Release: again: CommentWaiting —failed→ CommentWaitingStopped
      Note over Release: again: FindVersionPrStopped —findVersionPrStopped→ CommentWaiting
      Note over Release: again: GateVersionChildFailed —gateVersionChildFailed→ CommentWaiting
      Note over Release: again: CommentWaitingStopped —commentWaitingStopped→ PublishWaiting
      Note over Release: again: FirstPublish —brandNew→ CommentWaiting
      Note over Release: again: Publishing —versionHeld→ CommentWaiting
      Note over Release: again: Publishing —noTrustedPublisher→ CommentWaiting
      Note over Release: again: Publishing —publishFailed→ CommentWaiting
      Note over Release: again: Publishing —versionsMissing→ CommentWaiting
      Note over Release: again: Publishing —mergeVersionStopped→ CommentWaiting
      Note over Release: again: Publishing —waitPublishStopped→ CommentWaiting
      Note over Release: again: Publishing —confirmVersionsStopped→ CommentWaiting
    Release-->>-FollowUp: released | waitingOnHuman | nothingToRelease (ReleaseLayer joins)
  end
  Note over FollowUp: HandOff
  Shared-->>FollowUp: ComposeResults reads gate/*-*/filed.md
  Shared-->>FollowUp: ComposeResults reads gate/*-*/fixed.md
  Shared-->>FollowUp: ComposeResults reads gate/*-*/row.md
  Shared-->>FollowUp: ComposeResults reads gate/*-*/waiting.md
  Shared-->>FollowUp: ComposeResults reads gate/*-version/filed.md
  Shared-->>FollowUp: ComposeResults reads gate/*-version/fixed.md
  Shared-->>FollowUp: ComposeResults reads lanes/*/filed.md
  Shared-->>FollowUp: ComposeResults reads lanes/*/waiting.md
  Shared-->>FollowUp: ComposeResults reads merged/*-*.md
  Shared-->>FollowUp: ComposeResults reads release/*.md
  FollowUp->>FollowUp_agent: DraftCheckpoint (checkpoint.md, results.md)
  FollowUp_agent-->>FollowUp: checkpoint.md, DraftCheckpoint_rounds, missed, waiting
  FollowUp->>FollowUp_agent: PostCheckpoint (checkpoint.md, rootTicket, waiting, workspace)
  FollowUp_agent-->>FollowUp: PostCheckpoint_rounds, progressUrl
  FollowUp->>FollowUp_agent: WriteNote (checkpoint.md, handoff.md, rootTicket, sentWriteNote, sessionBranch, workspace)
  FollowUp_agent-->>FollowUp: handoff.md, WriteNote_rounds, noteUrl, sentWriteNote
  FollowUp->>FollowUp_agent: LinkNote (noteUrl, rootTicket)
  FollowUp_agent-->>FollowUp: LinkNote_rounds, linkUrl
  FollowUp->>FollowUp_agent: MarkTicket (rootTicket, waiting)
  FollowUp_agent-->>FollowUp: MarkTicket_rounds, markUrl
  Note over FollowUp: again: DraftCheckpoint —failed→ DraftCheckpointStopped
  Note over FollowUp: again: PostCheckpoint —failed→ PostCheckpointStopped
  Note over FollowUp: again: WriteNote —failed→ WriteNoteStopped
  Note over FollowUp: again: PostCheckpointStopped —postCheckpointStopped→ WriteNote
  Note over FollowUp: again: LinkNote —linked→ WaitingLeft
  Note over FollowUp: again: LinkNote —failed→ LinkNoteStopped
  Note over FollowUp: again: WriteNoteStopped —writeNoteStopped→ WaitingLeft
  Note over FollowUp: again: MarkTicket —failed→ MarkTicketStopped
  Note over FollowUp: again: LinkNoteStopped —linkNoteStopped→ WaitingLeft
  Note over FollowUp: again: Collection —claimStopped→ Report
  Note over FollowUp: again: Prepare —failed→ PrepareStopped
  Note over FollowUp: again: WriteLaneBrief —failed→ WriteLaneBriefStopped
  Note over FollowUp: again: PrepareStopped —prepareStopped→ Report
  Note over FollowUp: again: RunLanes —lanesLeft→ ReleaseLayer
  Note over FollowUp: again: RunLanes —childFailed→ ReleaseLayer
  Note over FollowUp: again: WriteLaneBriefStopped —writeLaneBriefStopped→ Report
  Note over FollowUp: again: ReleaseLayer —childFailed→ NextLayer
  Note over FollowUp: again: NextLayer —layerLeft→ ReleaseLayer
  Note over FollowUp: again: HandOff —noTicket→ Report
  Note over FollowUp: again: HandOff —listEmpty→ Report
  Note over FollowUp: again: HandOff —labelled→ Report
  Note over FollowUp: again: HandOff —wayfinderCommented→ Report
  Note over FollowUp: again: HandOff —draftCheckpointStopped→ Report
  Note over FollowUp: again: HandOff —markTicketStopped→ Report
```

