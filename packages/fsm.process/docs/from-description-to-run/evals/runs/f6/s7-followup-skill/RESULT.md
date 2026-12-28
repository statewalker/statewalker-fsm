# RESULT

Verified with stand-ins, no real agent tried: 3 process(es) compiled by the Formalize3 compiler from `model.json` (5415 lines) into 144 files (55846 lines). 65 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Change, Followup, Lane
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: Lanes.allMerged "Every lane ended with its issues merged and closed." joins two facts ("and closed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Lane/process.fsm.json: WorkIssue.issueMerged "The issue ended merged and closed." joins two facts ("and closed"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Change 97 pairs, 25 covering routes; Followup 57 pairs, 15 covering routes; Lane 28 pairs, 11 covering routes; 31 ms)
cases: ok (83 table leaves, 33435 cases, 36 from cases.json; 2890 ms)
  paths-needed: 72 crossings, 40 covered, 32 no path checks; keep 5 of 79 paths: change-confirm-release-check-failed-confirm-release-check-failed-elsewhere, change-fix-findings-check-failed-fix-findings-check-failed-elsewhere, lane-ask-branch-branch-given-elsewhere, publish-note-check-failed, real-as-given
  NEEDED      Change: var release (Brief, ConfirmRelease, ConfirmReleaseFailed, ConfirmReleaseCheckFailed → Handback): no path checks it where it is used
  NEEDED      Change: var humanDue (Brief, MarkWaiting, HoldRelease, MarkWaitingFailed, MarkWaitingCheckFailed, VersionPrFailed, VersionPrCheckFailed, HoldReleaseFailed, HoldReleaseCheckFailed → ChangeResult): no path checks it where it is used
  NEEDED      Change: var merged (Brief, MergePr → Handback): no path checks it where it is used
  NEEDED      Change: var criticalOpen (Brief, Judge → PassKind): no path checks it where it is used
  NEEDED      Change: var acceptedPr (Brief, Fix, VersionPr, FixFailed, FixCheckFailed → Fix, VersionPrFailed, VersionPrCheckFailed): no path checks it where it is used
  NEEDED      Change: var acceptedRelease (Brief, ConfirmRelease → ConfirmRelease, ConfirmReleaseFailed, ConfirmReleaseCheckFailed): no path checks it where it is used
  NEEDED      Change: var reviewPasses (NameRisk, Judge → Judge): no path checks it where it is used
  NEEDED      Change: var decision (Judge → Route): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Lane (Lanes → Lane/OpenLane, Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
  NEEDED      Followup: parameter branch of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter deferredBugs of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
  NEEDED      Followup: parameter releaseMechanics of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
  NEEDED      Followup: parameter hub of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
  NEEDED      Lane: var blocked (OpenLane, CheckBranch, AskBranch, CheckBranchFailed, CheckBranchCheckFailed → PickIssue): no path checks it where it is used
  NEEDED      Lane: var anyMerged (OpenLane, WorkIssue → PickIssue): no path checks it where it is used
  NEEDED      Lane: var humanDue (OpenLane, WorkIssue, WorkIssueChildFailed, ReleaseRepo, ReleaseRepoChildFailed → LaneResult): no path checks it where it is used
  NEEDED      Lane: parameter key of Change (WorkIssue → Change/Handback): no path checks it where it is used
  NEEDED      Lane: parameter issueNote of Change (WorkIssue → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter repo of Change (WorkIssue → Change/Brief, Change/VersionPrFailed, Change/VersionPrCheckFailed): no path checks it where it is used
  NEEDED      Lane: parameter checkout of Change (WorkIssue → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter deferredBugs of Change (WorkIssue → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter releaseMechanics of Change (WorkIssue → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter laneBrief of Change (WorkIssue → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter key of Change (ReleaseRepo → Change/Handback): no path checks it where it is used
  NEEDED      Lane: parameter issueNote of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter repo of Change (ReleaseRepo → Change/Brief, Change/VersionPrFailed, Change/VersionPrCheckFailed): no path checks it where it is used
  NEEDED      Lane: parameter checkout of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter deferredBugs of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter releaseMechanics of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
  NEEDED      Lane: parameter laneBrief of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
  branches: 25 decision branches, 14 taken by a path
  BRANCH      Change/Kind:issueGiven: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Kind:versionGiven: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/PassKind:fixesFirst: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/PassKind:evidenceOnly: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Route:reverifyDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Route:issueMergeDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Route:firstPublishDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/Route:versionMergeDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/ChangeResult:waitingOnHuman: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/ChangeResult:resolved: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Change/ChangeResult:released: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       as-given (resolved)
FAIL       change-confirm-release-check-failed-confirm-release-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-confirm-release-failed-confirm-release-failed-elsewhere (waitingOnHuman)
PASS       change-confirm-release-publish-failed-again-elsewhere (waitingOnHuman)
PASS       change-confirm-release-publisher-missing-elsewhere (waitingOnHuman)
PASS       change-confirm-release-revise (resolved)
PASS       change-confirm-release-versions-not-served-elsewhere (waitingOnHuman)
PASS       change-confirm-release-versions-served (resolved)
FAIL       change-fix-check-failed-fix-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-fix-failed-fix-failed-elsewhere (waitingOnHuman)
FAIL       change-fix-findings-check-failed-fix-findings-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-fix-findings-failed-fix-findings-failed-elsewhere (waitingOnHuman)
PASS       change-fix-findings-revise (resolved)
PASS       change-fix-revise (resolved)
FAIL       change-hold-release-check-failed-hold-release-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-hold-release-failed-hold-release-failed-elsewhere (waitingOnHuman)
PASS       change-hold-release-revise-elsewhere (waitingOnHuman)
FAIL       change-judge-check-failed-judge-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-judge-failed-judge-failed-elsewhere (waitingOnHuman)
PASS       change-judge-fix-decided (resolved)
PASS       change-judge-pass-asked-twice (resolved)
PASS       change-judge-passes-spent-elsewhere (waitingOnHuman)
PASS       change-judge-revise (resolved)
FAIL       change-mark-waiting-check-failed-mark-waiting-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-mark-waiting-failed-mark-waiting-failed-elsewhere (waitingOnHuman)
PASS       change-mark-waiting-revise-elsewhere (waitingOnHuman)
FAIL       change-merge-pr-check-failed-merge-pr-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-merge-pr-failed-merge-pr-failed-elsewhere (waitingOnHuman)
PASS       change-merge-pr-merge-refused-elsewhere (waitingOnHuman)
PASS       change-merge-pr-revise (resolved)
FAIL       change-merge-version-check-failed-merge-version-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-merge-version-failed-merge-version-failed-elsewhere (waitingOnHuman)
PASS       change-merge-version-revise (resolved)
PASS       change-merge-version-version-refused-elsewhere (waitingOnHuman)
FAIL       change-name-risk-check-failed-name-risk-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-name-risk-failed-name-risk-failed-elsewhere (waitingOnHuman)
PASS       change-name-risk-revise (resolved)
PASS       change-pass-kind-fixes-first-twice (resolved)
FAIL       change-rerun-publish-check-failed-rerun-publish-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-rerun-publish-failed-rerun-publish-failed-elsewhere (waitingOnHuman)
PASS       change-rerun-publish-revise (resolved)
FAIL       change-review-check-failed-review-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-review-failed-review-failed-elsewhere (waitingOnHuman)
PASS       change-review-revise (resolved)
PASS       change-route-first-publish-due-elsewhere (waitingOnHuman)
FAIL       change-version-pr-check-failed-version-pr-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       change-version-pr-failed-version-pr-failed-elsewhere (waitingOnHuman)
PASS       change-version-pr-revise (resolved)
PASS       checkpoint-check-failed (resolved)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       collect-failed-waiting-on-human (waitingOnHuman)
PASS       collect-revised (resolved)
PASS       flag-root-check-failed (waitingOnHuman)
PASS       flag-root-failed (waitingOnHuman)
PASS       flag-root-labelled (waitingOnHuman)
PASS       flag-root-revised (waitingOnHuman)
PASS       flag-root-waiting-commented (waitingOnHuman)
PASS       judge-note-check-failed (resolved)
PASS       judge-note-failed (resolved)
PASS       lane-ask-branch-branch-given-elsewhere (waitingOnHuman)
FAIL       lane-check-branch-check-failed-check-branch-check-failed-elsewhere (route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked)
PASS       lane-check-branch-failed-check-branch-failed-elsewhere (waitingOnHuman)
PASS       lane-check-branch-no-pr-open-elsewhere (waitingOnHuman)
PASS       lane-check-branch-revise-elsewhere (waitingOnHuman)
PASS       lane-issues-behind-none-left-elsewhere (waitingOnHuman)
PASS       lane-pick-issue-branch-blocked-elsewhere (waitingOnHuman)
PASS       nothing-to-do (nothingToDo)
PASS       prepare-check-failed-waiting-on-human (waitingOnHuman)
PASS       prepare-failed-waiting-on-human (waitingOnHuman)
PASS       publish-note-check-failed (resolved)
PASS       publish-note-failed (resolved)
PASS       publish-note-note-published (resolved)
PASS       publish-note-revised (resolved)
PASS       resolved (resolved)
PASS       waiting-on-human (waitingOnHuman)
PASS       write-brief-check-failed-waiting-on-human (waitingOnHuman)
PASS       write-brief-failed-waiting-on-human (waitingOnHuman)
AMBIGUOUS  change-confirm-release-revise: its checks also pass on change-confirm-release-versions-served, change-merge-version-revise, change-rerun-publish-revise (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-confirm-release-versions-served: its checks also pass on change-confirm-release-revise, change-merge-version-revise, change-rerun-publish-revise (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-fix-findings-revise: its checks also pass on change-judge-fix-decided (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-fix-revise: its checks also pass on change-judge-pass-asked-twice, change-judge-revise, change-merge-pr-revise, change-name-risk-revise, change-pass-kind-fixes-first-twice, change-review-revise, change-version-pr-revise, resolved (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-hold-release-revise-elsewhere: its checks also pass on change-merge-version-failed-merge-version-failed-elsewhere (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-judge-fix-decided: its checks also pass on change-fix-findings-revise (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-judge-revise: its checks also pass on change-fix-revise, change-judge-pass-asked-twice, change-merge-pr-revise, change-name-risk-revise, change-pass-kind-fixes-first-twice, change-review-revise, change-version-pr-revise, resolved (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-mark-waiting-revise-elsewhere: its checks also pass on change-name-risk-failed-name-risk-failed-elsewhere (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-merge-pr-revise: its checks also pass on change-fix-revise, change-judge-pass-asked-twice, change-judge-revise, change-name-risk-revise, change-pass-kind-fixes-first-twice, change-review-revise, change-version-pr-revise, resolved (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-merge-version-failed-merge-version-failed-elsewhere: its checks also pass on change-hold-release-revise-elsewhere (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-merge-version-revise: its checks also pass on change-confirm-release-revise, change-confirm-release-versions-served, change-rerun-publish-revise (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-name-risk-failed-name-risk-failed-elsewhere: its checks also pass on change-mark-waiting-revise-elsewhere (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-name-risk-revise: its checks also pass on change-fix-revise, change-judge-pass-asked-twice, change-judge-revise, change-merge-pr-revise, change-pass-kind-fixes-first-twice, change-review-revise, change-version-pr-revise, resolved (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-review-revise: its checks also pass on change-fix-revise, change-judge-pass-asked-twice, change-judge-revise, change-merge-pr-revise, change-name-risk-revise, change-pass-kind-fixes-first-twice, change-version-pr-revise, resolved (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  change-version-pr-revise: its checks also pass on change-fix-findings-revise, change-fix-revise, change-judge-fix-decided, change-judge-pass-asked-twice, change-judge-revise, change-merge-pr-revise, change-name-risk-revise, change-pass-kind-fixes-first-twice, change-review-revise, resolved (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
AMBIGUOUS  resolved: its checks also pass on change-fix-findings-revise, change-fix-revise, change-judge-fix-decided, change-judge-pass-asked-twice, change-judge-revise, change-merge-pr-revise, change-name-risk-revise, change-pass-kind-fixes-first-twice, change-review-revise, change-version-pr-revise (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
  unproved  Followup: 2 of 57 pair(s) no path's trace takes, each on a covering route: Lanes:childFailed, LanesChildFailed:lanesChildFailed
  unproved  Lane: 5 of 28 pair(s) no path's trace takes, each on a covering route: Issues/AskBranch:reask, Issues/WorkIssue:childFailed, ReleaseRepo:childFailed, Issues/WorkIssueChildFailed:workIssueChildFailed, ReleaseRepoChildFailed:releaseRepoChildFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Followup/LanesChildFailed: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/WorkIssueChildFailed: no generated path sends workIssueChildFailed (a path made for it stops: Lanes: Lane never sends WorkIssueChildFailed:workIssueChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/ReleaseRepoChildFailed: no generated path sends releaseRepoChildFailed (a path made for it stops: Lanes: Lane never sends ReleaseRepoChildFailed:releaseRepoChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Followup/Result: waiting → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/Result: allDone → the end resolved: sent as resolved
EVENT   Lane/LaneResult: laneWaits → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Lane/LaneResult: laneDone → the end resolved: sent as resolved
EVENT   Change/ChangeResult: changeWaits → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Change/ChangeResult: issueDone → the end resolved: sent as resolved
EVENT   Change/ChangeResult: versionDone → the end released: sent as released
```

## Findings

- contested `cover:Followup/LanesChildFailed`: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: Each agent step of the child routes its own failures to the human, so no generated path can make the child fail. The route stays for a failure of the engine itself: the owner asked that it be reported and the run go on.
- contested `cover:Lane/WorkIssueChildFailed`: no generated path sends workIssueChildFailed (a path made for it stops: Lanes: Lane never sends WorkIssueChildFailed:workIssueChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: Each agent step of the child routes its own failures to the human, so no generated path can make the child fail. The route stays for a failure of the engine itself: the owner asked that it be reported and the run go on.
- contested `cover:Lane/ReleaseRepoChildFailed`: no generated path sends releaseRepoChildFailed (a path made for it stops: Lanes: Lane never sends ReleaseRepoChildFailed:releaseRepoChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen The writer's reason: Each agent step of the child routes its own failures to the human, so no generated path can make the child fail. The route stays for a failure of the engine itself: the owner asked that it be reported and the run go on.
- unchecked `needed:Change`: var release (Brief, ConfirmRelease, ConfirmReleaseFailed, ConfirmReleaseCheckFailed → Handback): no path checks it where it is used
- unchecked `needed:Change`: var humanDue (Brief, MarkWaiting, HoldRelease, MarkWaitingFailed, MarkWaitingCheckFailed, VersionPrFailed, VersionPrCheckFailed, HoldReleaseFailed, HoldReleaseCheckFailed → ChangeResult): no path checks it where it is used
- unchecked `needed:Change`: var merged (Brief, MergePr → Handback): no path checks it where it is used
- unchecked `needed:Change`: var criticalOpen (Brief, Judge → PassKind): no path checks it where it is used
- unchecked `needed:Change`: var acceptedPr (Brief, Fix, VersionPr, FixFailed, FixCheckFailed → Fix, VersionPrFailed, VersionPrCheckFailed): no path checks it where it is used
- unchecked `needed:Change`: var acceptedRelease (Brief, ConfirmRelease → ConfirmRelease, ConfirmReleaseFailed, ConfirmReleaseCheckFailed): no path checks it where it is used
- unchecked `needed:Change`: var reviewPasses (NameRisk, Judge → Judge): no path checks it where it is used
- unchecked `needed:Change`: var decision (Judge → Route): no path checks it where it is used
- unchecked `needed:Followup`: parameter checkout of Lane (Lanes → Lane/OpenLane, Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
- unchecked `needed:Followup`: parameter branch of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter deferredBugs of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
- unchecked `needed:Followup`: parameter releaseMechanics of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
- unchecked `needed:Followup`: parameter issues of Lane (Lanes → Lane/OpenLane): no path checks it where it is used
- unchecked `needed:Followup`: parameter laneBrief of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
- unchecked `needed:Followup`: parameter hub of Lane (Lanes → Lane/WorkIssue, Lane/ReleaseRepo): no path checks it where it is used
- unchecked `needed:Lane`: var blocked (OpenLane, CheckBranch, AskBranch, CheckBranchFailed, CheckBranchCheckFailed → PickIssue): no path checks it where it is used
- unchecked `needed:Lane`: var anyMerged (OpenLane, WorkIssue → PickIssue): no path checks it where it is used
- unchecked `needed:Lane`: var humanDue (OpenLane, WorkIssue, WorkIssueChildFailed, ReleaseRepo, ReleaseRepoChildFailed → LaneResult): no path checks it where it is used
- unchecked `needed:Lane`: parameter key of Change (WorkIssue → Change/Handback): no path checks it where it is used
- unchecked `needed:Lane`: parameter issueNote of Change (WorkIssue → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter repo of Change (WorkIssue → Change/Brief, Change/VersionPrFailed, Change/VersionPrCheckFailed): no path checks it where it is used
- unchecked `needed:Lane`: parameter checkout of Change (WorkIssue → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter deferredBugs of Change (WorkIssue → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter releaseMechanics of Change (WorkIssue → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter laneBrief of Change (WorkIssue → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter key of Change (ReleaseRepo → Change/Handback): no path checks it where it is used
- unchecked `needed:Lane`: parameter issueNote of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter repo of Change (ReleaseRepo → Change/Brief, Change/VersionPrFailed, Change/VersionPrCheckFailed): no path checks it where it is used
- unchecked `needed:Lane`: parameter checkout of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter deferredBugs of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter releaseMechanics of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
- unchecked `needed:Lane`: parameter laneBrief of Change (ReleaseRepo → Change/Brief): no path checks it where it is used
- contested `path:change-confirm-release-check-failed-confirm-release-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `ConfirmReleaseCheckFailed` sends `confirmReleaseCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-fix-check-failed-fix-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `FixCheckFailed` sends `fixCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-fix-findings-check-failed-fix-findings-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `FixFindingsCheckFailed` sends `fixFindingsCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-hold-release-check-failed-hold-release-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `HoldReleaseCheckFailed` sends `holdReleaseCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-judge-check-failed-judge-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `JudgeCheckFailed` sends `judgeCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-mark-waiting-check-failed-mark-waiting-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `MarkWaitingCheckFailed` sends `markWaitingCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-merge-pr-check-failed-merge-pr-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `MergePrCheckFailed` sends `mergePrCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-merge-version-check-failed-merge-version-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `MergeVersionCheckFailed` sends `mergeVersionCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-name-risk-check-failed-name-risk-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `NameRiskCheckFailed` sends `nameRiskCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-rerun-publish-check-failed-rerun-publish-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `RerunPublishCheckFailed` sends `rerunPublishCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-review-check-failed-review-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `ReviewCheckFailed` sends `reviewCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:change-version-pr-check-failed-version-pr-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Change: `VersionPrCheckFailed` sends `versionPrCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.
- contested `path:lane-check-branch-check-failed-check-branch-check-failed-elsewhere`: route Checkpoint:checkpointed: not found after HasRoot;route JudgeNote:noteNotNeeded: not found after HasRoot;route FlagRoot:labelled: not found after Blocked (this path: one Lane: `CheckBranchCheckFailed` sends `checkBranchCheckFailed`, on the route of `flag-root-labelled`) The writer's reason: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `waiting-on-human` | `waitingOnHuman` | the shortest route to the end `waitingOnHuman` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `publish-note-note-published` | `resolved` | `PublishNote` sends `notePublished` back to `Blocked` once |
| `flag-root-labelled` | `waitingOnHuman` | `FlagRoot` sends `labelled` back to `Report` once |
| `flag-root-waiting-commented` | `waitingOnHuman` | `FlagRoot` sends `waitingCommented` back to `Report` once |
| `checkpoint-failed` | `resolved` | `CheckpointFailed` sends `checkpointFailed` back to `JudgeNote` once |
| `checkpoint-check-failed` | `resolved` | `CheckpointCheckFailed` sends `checkpointCheckFailed` back to `JudgeNote` once |
| `judge-note-failed` | `resolved` | `JudgeNoteFailed` sends `judgeNoteFailed` back to `Blocked` once |
| `judge-note-check-failed` | `resolved` | `JudgeNoteCheckFailed` sends `judgeNoteCheckFailed` back to `Blocked` once |
| `publish-note-failed` | `resolved` | `PublishNoteFailed` sends `publishNoteFailed` back to `Blocked` once |
| `publish-note-check-failed` | `resolved` | `PublishNoteCheckFailed` sends `publishNoteCheckFailed` back to `Blocked` once |
| `flag-root-failed` | `waitingOnHuman` | `FlagRootFailed` sends `flagRootFailed` back to `Report` once |
| `flag-root-check-failed` | `waitingOnHuman` | `FlagRootCheckFailed` sends `flagRootCheckFailed` back to `Report` once |
| `collect-revised` | `resolved` | the check sends a malformed answer back once: `Collect`, `Prepare`, `WriteBrief`, `JudgeNote` |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint` |
| `publish-note-revised` | `resolved` | the check sends a malformed answer back once: `PublishNote` |
| `flag-root-revised` | `waitingOnHuman` | the check sends a malformed answer back once: `FlagRoot` |
| `lane-pick-issue-branch-blocked-elsewhere` | `waitingOnHuman` | one Lane: `PickIssue` sends `branchBlocked`, on the route of `flag-root-labelled` |
| `lane-issues-behind-none-left-elsewhere` | `waitingOnHuman` | one Lane: `IssuesBehind` sends `noneLeft`, on the route of `flag-root-labelled` |
| `lane-check-branch-no-pr-open-elsewhere` | `waitingOnHuman` | one Lane: `CheckBranch` sends `noPrOpen`, on the route of `flag-root-labelled` |
| `lane-ask-branch-branch-given-elsewhere` | `waitingOnHuman` | one Lane: `AskBranch` sends `branchGiven`, on the route of `flag-root-labelled` |
| `lane-check-branch-failed-check-branch-failed-elsewhere` | `waitingOnHuman` | one Lane: `CheckBranchFailed` sends `checkBranchFailed`, on the route of `flag-root-labelled` |
| `lane-check-branch-check-failed-check-branch-check-failed-elsewhere` | `waitingOnHuman` | one Lane: `CheckBranchCheckFailed` sends `checkBranchCheckFailed`, on the route of `flag-root-labelled` |
| `lane-check-branch-revise-elsewhere` | `waitingOnHuman` | one Lane: the check sends `CheckBranch`'s malformed answer back once, on the route of `flag-root-labelled` |
| `change-judge-passes-spent-elsewhere` | `waitingOnHuman` | one Change: loop `reviewPasses` spent, `Judge` sends `passesSpent`, on the route of `flag-root-labelled` |
| `change-confirm-release-publish-failed-again-elsewhere` | `waitingOnHuman` | one Change: loop `publishReruns` spent, `ConfirmRelease` sends `publishFailedAgain`, on the route of `flag-root-labelled` |
| `change-judge-pass-asked-twice` | `resolved` | one Change: loop `reviewPasses` taken twice, on the route of `resolved` |
| `change-pass-kind-fixes-first-twice` | `resolved` | one Change: `PassKind` sends `fixesFirst` back to `FixFindings` twice, on the route of `resolved` |
| `change-judge-fix-decided` | `resolved` | one Change: `Judge` sends `fixDecided`, on the route of `resolved` |
| `change-route-first-publish-due-elsewhere` | `waitingOnHuman` | one Change: `Route` sends `firstPublishDue`, on the route of `flag-root-labelled` |
| `change-merge-pr-merge-refused-elsewhere` | `waitingOnHuman` | one Change: `MergePr` sends `mergeRefused`, on the route of `flag-root-labelled` |
| `change-merge-version-version-refused-elsewhere` | `waitingOnHuman` | one Change: `MergeVersion` sends `versionRefused`, on the route of `flag-root-labelled` |
| `change-confirm-release-versions-served` | `resolved` | one Change: `ConfirmRelease` sends `versionsServed`, on the route of `resolved` |
| `change-confirm-release-publisher-missing-elsewhere` | `waitingOnHuman` | one Change: `ConfirmRelease` sends `publisherMissing`, on the route of `flag-root-labelled` |
| `change-confirm-release-versions-not-served-elsewhere` | `waitingOnHuman` | one Change: `ConfirmRelease` sends `versionsNotServed`, on the route of `flag-root-labelled` |
| `change-fix-failed-fix-failed-elsewhere` | `waitingOnHuman` | one Change: `FixFailed` sends `fixFailed`, on the route of `flag-root-labelled` |
| `change-fix-check-failed-fix-check-failed-elsewhere` | `waitingOnHuman` | one Change: `FixCheckFailed` sends `fixCheckFailed`, on the route of `flag-root-labelled` |
| `change-name-risk-failed-name-risk-failed-elsewhere` | `waitingOnHuman` | one Change: `NameRiskFailed` sends `nameRiskFailed`, on the route of `flag-root-labelled` |
| `change-name-risk-check-failed-name-risk-check-failed-elsewhere` | `waitingOnHuman` | one Change: `NameRiskCheckFailed` sends `nameRiskCheckFailed`, on the route of `flag-root-labelled` |
| `change-review-failed-review-failed-elsewhere` | `waitingOnHuman` | one Change: `ReviewFailed` sends `reviewFailed`, on the route of `flag-root-labelled` |
| `change-review-check-failed-review-check-failed-elsewhere` | `waitingOnHuman` | one Change: `ReviewCheckFailed` sends `reviewCheckFailed`, on the route of `flag-root-labelled` |
| `change-judge-failed-judge-failed-elsewhere` | `waitingOnHuman` | one Change: `JudgeFailed` sends `judgeFailed`, on the route of `flag-root-labelled` |
| `change-judge-check-failed-judge-check-failed-elsewhere` | `waitingOnHuman` | one Change: `JudgeCheckFailed` sends `judgeCheckFailed`, on the route of `flag-root-labelled` |
| `change-fix-findings-failed-fix-findings-failed-elsewhere` | `waitingOnHuman` | one Change: `FixFindingsFailed` sends `fixFindingsFailed`, on the route of `flag-root-labelled` |
| `change-fix-findings-check-failed-fix-findings-check-failed-elsewhere` | `waitingOnHuman` | one Change: `FixFindingsCheckFailed` sends `fixFindingsCheckFailed`, on the route of `flag-root-labelled` |
| `change-merge-pr-failed-merge-pr-failed-elsewhere` | `waitingOnHuman` | one Change: `MergePrFailed` sends `mergePrFailed`, on the route of `flag-root-labelled` |
| `change-merge-pr-check-failed-merge-pr-check-failed-elsewhere` | `waitingOnHuman` | one Change: `MergePrCheckFailed` sends `mergePrCheckFailed`, on the route of `flag-root-labelled` |
| `change-mark-waiting-failed-mark-waiting-failed-elsewhere` | `waitingOnHuman` | one Change: `MarkWaitingFailed` sends `markWaitingFailed`, on the route of `flag-root-labelled` |
| `change-mark-waiting-check-failed-mark-waiting-check-failed-elsewhere` | `waitingOnHuman` | one Change: `MarkWaitingCheckFailed` sends `markWaitingCheckFailed`, on the route of `flag-root-labelled` |
| `change-version-pr-failed-version-pr-failed-elsewhere` | `waitingOnHuman` | one Change: `VersionPrFailed` sends `versionPrFailed`, on the route of `flag-root-labelled` |
| `change-version-pr-check-failed-version-pr-check-failed-elsewhere` | `waitingOnHuman` | one Change: `VersionPrCheckFailed` sends `versionPrCheckFailed`, on the route of `flag-root-labelled` |
| `change-merge-version-failed-merge-version-failed-elsewhere` | `waitingOnHuman` | one Change: `MergeVersionFailed` sends `mergeVersionFailed`, on the route of `flag-root-labelled` |
| `change-merge-version-check-failed-merge-version-check-failed-elsewhere` | `waitingOnHuman` | one Change: `MergeVersionCheckFailed` sends `mergeVersionCheckFailed`, on the route of `flag-root-labelled` |
| `change-confirm-release-failed-confirm-release-failed-elsewhere` | `waitingOnHuman` | one Change: `ConfirmReleaseFailed` sends `confirmReleaseFailed`, on the route of `flag-root-labelled` |
| `change-confirm-release-check-failed-confirm-release-check-failed-elsewhere` | `waitingOnHuman` | one Change: `ConfirmReleaseCheckFailed` sends `confirmReleaseCheckFailed`, on the route of `flag-root-labelled` |
| `change-rerun-publish-failed-rerun-publish-failed-elsewhere` | `waitingOnHuman` | one Change: `RerunPublishFailed` sends `rerunPublishFailed`, on the route of `flag-root-labelled` |
| `change-rerun-publish-check-failed-rerun-publish-check-failed-elsewhere` | `waitingOnHuman` | one Change: `RerunPublishCheckFailed` sends `rerunPublishCheckFailed`, on the route of `flag-root-labelled` |
| `change-hold-release-failed-hold-release-failed-elsewhere` | `waitingOnHuman` | one Change: `HoldReleaseFailed` sends `holdReleaseFailed`, on the route of `flag-root-labelled` |
| `change-hold-release-check-failed-hold-release-check-failed-elsewhere` | `waitingOnHuman` | one Change: `HoldReleaseCheckFailed` sends `holdReleaseCheckFailed`, on the route of `flag-root-labelled` |
| `change-fix-revise` | `resolved` | one Change: the check sends `Fix`'s malformed answer back once, on the route of `resolved` |
| `change-name-risk-revise` | `resolved` | one Change: the check sends `NameRisk`'s malformed answer back once, on the route of `resolved` |
| `change-review-revise` | `resolved` | one Change: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `change-judge-revise` | `resolved` | one Change: the check sends `Judge`'s malformed answer back once, on the route of `resolved` |
| `change-fix-findings-revise` | `resolved` | one Change: the check sends `FixFindings`'s malformed answer back once, on the route of `resolved` |
| `change-merge-pr-revise` | `resolved` | one Change: the check sends `MergePr`'s malformed answer back once, on the route of `resolved` |
| `change-mark-waiting-revise-elsewhere` | `waitingOnHuman` | one Change: the check sends `MarkWaiting`'s malformed answer back once, on the route of `flag-root-labelled` |
| `change-version-pr-revise` | `resolved` | one Change: the check sends `VersionPr`'s malformed answer back once, on the route of `resolved` |
| `change-merge-version-revise` | `resolved` | one Change: the check sends `MergeVersion`'s malformed answer back once, on the route of `resolved` |
| `change-confirm-release-revise` | `resolved` | one Change: the check sends `ConfirmRelease`'s malformed answer back once, on the route of `resolved` |
| `change-rerun-publish-revise` | `resolved` | one Change: the check sends `RerunPublish`'s malformed answer back once, on the route of `resolved` |
| `change-hold-release-revise-elsewhere` | `waitingOnHuman` | one Change: the check sends `HoldRelease`'s malformed answer back once, on the route of `flag-root-labelled` |
| `collect-failed-waiting-on-human` | `waitingOnHuman` | `Collect` sends `failed`; there `Result` sends `waitingOnHuman` |
| `prepare-check-failed-waiting-on-human` | `waitingOnHuman` | `Prepare` sends `checkFailed`; there `Result` sends `waitingOnHuman` |
| `prepare-failed-waiting-on-human` | `waitingOnHuman` | `Prepare` sends `failed`; there `Result` sends `waitingOnHuman` |
| `write-brief-check-failed-waiting-on-human` | `waitingOnHuman` | `WriteBrief` sends `checkFailed`; there `Result` sends `waitingOnHuman` |
| `write-brief-failed-waiting-on-human` | `waitingOnHuman` | `WriteBrief` sends `failed`; there `Result` sends `waitingOnHuman` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |

Notes:
- no writer of needsHuman before it is read
- path lane-issues-behind-none-left-twice dropped: not realizable by the generated data (Lanes: Lane never sends IssuesBehind:noneLeft)
- path lane-issues-behind-none-left-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends IssuesBehind:noneLeft)
- path lane-check-branch-pr-left-open-twice dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranch:prLeftOpen)
- path lane-check-branch-pr-left-open-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranch:prLeftOpen)
- path lane-check-branch-no-pr-open-twice dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranch:noPrOpen)
- path lane-check-branch-no-pr-open-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranch:noPrOpen)
- path lane-ask-branch-branch-given-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-branch-given-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:branchGiven)
- path lane-ask-branch-no-branch-twice dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranch)
- path lane-ask-branch-no-branch-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends AskBranch:noBranch)
- path lane-check-branch-failed-check-branch-failed-twice dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranchFailed:checkBranchFailed)
- path lane-check-branch-failed-check-branch-failed-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranchFailed:checkBranchFailed)
- path lane-check-branch-check-failed-check-branch-check-failed-twice dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranchCheckFailed:checkBranchCheckFailed)
- path lane-check-branch-check-failed-check-branch-check-failed-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends CheckBranchCheckFailed:checkBranchCheckFailed)
- path lane-work-issue-child-failed-work-issue-child-failed dropped: not realizable by the generated data (Lanes: Lane never sends WorkIssueChildFailed:workIssueChildFailed)
- path lane-work-issue-child-failed-work-issue-child-failed-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends WorkIssueChildFailed:workIssueChildFailed)
- path lane-release-repo-child-failed-release-repo-child-failed dropped: not realizable by the generated data (Lanes: Lane never sends ReleaseRepoChildFailed:releaseRepoChildFailed)
- path lane-release-repo-child-failed-release-repo-child-failed-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends ReleaseRepoChildFailed:releaseRepoChildFailed)
- path change-rerun-publish-publish-rerun-twice dropped: not realizable by the generated data (Lanes: Lane never sends RerunPublish:publishRerun (OpenLane:laneOpened > PickIssue:issueLeft > WorkIssue:issueWaits > IssuesBehind:restLeft > CheckBranch:prLeftOpen > PickIssue:branchBlocked > AskBranch:branchGiven > PickIssue:issueLeft > WorkIssue:issueMerged > PickIssue:releaseDue > ReleaseRepo Change never sends RerunPublish:publishRerun))
- path change-rerun-publish-publish-rerun-twice-elsewhere dropped: not realizable by the generated data (Lanes: Lane never sends RerunPublish:publishRerun (OpenLane:laneOpened > PickIssue:issueLeft > WorkIssue:issueWaits > IssuesBehind:restLeft > CheckBranch:prLeftOpen > PickIssue:branchBlocked > AskBranch:branchGiven > PickIssue:issueLeft > WorkIssue:issueMerged > PickIssue:releaseDue > ReleaseRepo Change never sends RerunPublish:publishRerun))

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `passes` | Does the first review count among the three passes? | Yes: three reviews in all, the first review plus at most two re-verifications. The text says "at most three passes" and calls the later ones "A re-verification pass", which reads as the first review being a pass too; this is also the tighter bound. | assume | Change.loops.reviewPasses (bound 2 after the first review) |
| `child-failure:Followup/Lanes.next.childFailed` | when one Lane child fails, what happens to the others and to Followup? Today the whole run fails | Practice, supported by the text: the other lanes carry on and Followup does not fail. The failed lane's unfinished issues are reported as waiting on human, with what stopped it, and Followup still runs the hand-off. A lane "stops for that repository and hands back", and each issue ends "merged and closed, or waiting on human". | fact | Followup/Lanes.next.childFailed → Gather, with needsHuman and stopped; Gather lists the unfinished issues |
| `noBranch` | What happens to the rest of a lane when the human gives no other branch name? | The lane stops, and its issues not started are listed as waiting on human (needed: another branch name, or the open pull request settled). This fits "The lane then stops for that repository and hands back" and keeps the run from hanging on a reply. | assume | Lane/AskBranch.noBranch: the queue is emptied into notes |
| `child-failure:Lane/WorkIssue.next.childFailed` | when one Change child fails, what happens to the others and to Lane? Today the whole run fails | That issue waits on human with what stopped it, and the Lane does not fail. If the failed Change left a pull request open, the Lane stops for that repository, because "A pull request left open blocks the branch", and its remaining issues are listed as waiting. If no pull request is left open, the Lane goes on to the next issue, setting aside any that builds on the failed one. Other lanes are unaffected. | assume | Lane/WorkIssue.next.childFailed → CheckBranch: an open pull request blocks the lane, else it goes on without heldIssues |
| `partialRelease` | Does a repository release what it merged when another of its issues waits on human? | Yes: release what merged. The purpose is to get each issue through to release, and finished fixes should not be held back by an unrelated issue that waits on a human. The text's exception still applies: a version pull request that would publish a brand-new package stays open. | assume | Lane/PickIssue.releaseDue (anyMerged); Change/Route.firstPublishDue keeps a brand-new package open |
| `child-failure:Lane/ReleaseRepo.next.childFailed` | when one Change child fails, what happens to the others and to Lane? Today the whole run fails | That repository's release waits on human, with what stopped it and the version pull request left open (or whichever step failed). The merged issues stay merged and closed, the Lane hands back without failing, and the other lanes continue. The hand-off lists the unreleased repository under Waiting on human. | assume | Lane/ReleaseRepo.next.childFailed → HandBackLane, with the reason in notes |
| `noRootTicket` | Where does the checkpoint go when the human named a list of issues and no root ticket? | Only into the report to the human. Each waiting issue already carries its own Waiting on human comment with the exact steps, so copying the checkpoint onto every issue adds only noise. | assume | Followup/HasRoot.noRoot: only report.md carries the checkpoint |
| `notServed` | What happens when the publish job fails without a 404, or npm does not serve a version after a green job? | Re-run the publish job first: if the job failed without a 404, re-run only the failed jobs once (the text's CI flakes rule), and file the flake if the re-run passes. If it fails again, comment what was seen and wait on human. If the job is green but npm does not serve the version, re-check npm view for a few minutes to allow for registry propagation (common practice), then comment and wait on human. | assume | Change/ConfirmRelease, RerunPublish and loops.publishReruns (bound 1), then HoldRelease |
| `evidence` | How often may the reviewer be asked to reproduce a fix through the shipped dependencies before the pull request waits on human? | Each request counts as one of the three passes. This reuses the text's one bound, "at most three passes", without inventing a second limit; if the fix still has no evidence through the shipped dependencies after the third pass, the pull request waits on human. | assume | Change/Judge.passAsked, counted in loops.reviewPasses with the critical fixes |
| `stopped` | What happens when an agent of a lane cannot finish its step, or GitHub refuses it? | The issue waits on human with what stopped it, and the lane goes on, since each issue is meant to end "merged and closed, or waiting on human" with the exact steps. The one exception is from the text: if a pull request is left open on the session branch, the lane stops for that repository and its remaining issues are listed as waiting. The whole run does not stop. | assume | Change/MarkWaiting, then Lane/CheckBranch: the lane goes on unless a pull request is left open |

## Outside systems and their fakes

- github: The repositories with their issues, pull requests and CI, reached with gh and git. Fake: a git repository in `fixtures/hub`, `fixtures/core`, `fixtures/app`, made by `fixtures/setup.sh`; agents reach it through the start parameter `hub`.
- npm: The npm registry the packages are published to. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- Lower layers do not strictly merge and release before higher ones: the lanes run at the same time: The source starts all lanes at once and also wants lower layers to land first; parallel children cannot be held in an order. The plan keeps the layer order. (source: "so lower layers merge and release first")
- A lane of more than about seven issues is not split into batches: The split keeps one agent's context small. Here every issue is a child of its own, taken in sequence, so no agent holds them all, and the release comes after the last one. (source: "Split a lane of more than about seven issues into sequential batches")
- The session's gate steps run inside each lane's process, not in one session shared by all lanes: The gate is one pull request's work, repeated per handback; the role that reviews, judges and merges the version stays the session's. (source: "which **you** run for every pull request")
- A failed lane is routed, though no generated path fails one: Each agent step of the child routes its own failures to the human, so no generated path can make the child fail. The route stays for a failure of the engine itself: the owner asked that it be reported and the run go on. (source: "Start one background lane per repository, all at once")
- A failed issue child is routed, though no generated path fails one: Each agent step of the child routes its own failures to the human, so no generated path can make the child fail. The route stays for a failure of the engine itself: the owner asked that it be reported and the run go on. (source: "starts its next issue")
- A failed release child is routed, though no generated path fails one: Each agent step of the child routes its own failures to the human, so no generated path can make the child fail. The route stays for a failure of the engine itself: the owner asked that it be reported and the run go on. (source: "A lane's last step hands back its repository's version pull request")
- After ConfirmReleaseCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After FixCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After FixFindingsCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After HoldReleaseCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After JudgeCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After MarkWaitingCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After MergePrCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After MergeVersionCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After NameRiskCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After RerunPublishCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After ReviewCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After VersionPrCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")
- After CheckBranchCheckFailed, the generated path does not see the checkpoint, the note's verdict and the flag it expects: The model gives this step's failed and checkFailed the same sets and the same route, and the findings name only the checkFailed paths. The work is handed to the human, and Checkpoint, JudgeNote and FlagRoot come after it with rules that do not depend on which step failed or how. Blocked is found on the path, so the run goes on past them: they answered with another event than the path expects. That points to the path's stand-in answers for these three steps, not to the model. This is reasoned from the model and the findings, not confirmed by running the path; shorter routes and fewer correction rounds were tried and changed nothing. (source: "Checkpoint the root ticket first")

## Assumptions and ambiguities

- The lane claims each issue on the session's behalf, when it starts it: The source says that the session claims each issue but gives the claim no step; claiming at the start keeps the claim live. (source: "the session claims each issue")
- When every named issue is set aside, the run ends with the reasons and no checkpoint: There is no progress to checkpoint. (source: "is set aside with a stated reason")
- A lane stopped by an open pull request first asks for another branch name, also after a failed child; it stops for good when none is given: The source asks the human before the rest of the lane starts, and the owner lists the rest as waiting when no name comes. (source: "Ask the human for another branch name before starting the rest of that lane")

## Out of scope

- Lanes have no Agent tool to launch a reviewer: The source's own runtime: here the process starts the reviewer. (source: "because lanes have no Agent tool to launch a reviewer")
- Running lanes and reviewers in the background: The engine runs the children and the agent steps; only the waits inside a step are told to the agents. (source: "Pollers in the foreground hit the 10-minute limit")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `nothingToDo` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/WriteBrief` | session | small | low | `briefed` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/JudgeNote` | session | normal | medium | `noteNotNeeded`, `noteWritten` |
| `Followup/PublishNote` | session | small | low | `notePublished` |
| `Followup/FlagRoot` | session | small | low | `labelled`, `waitingCommented` |
| `Lane/CheckBranch` | lane | small | medium | `prLeftOpen`, `noPrOpen` |
| `Change/Fix` | lane | big | high | `handedBack`, `humanNeeded` |
| `Change/NameRisk` | session | normal | medium | `riskNamed` |
| `Change/Review` | reviewer | big | high | `reviewed` |
| `Change/Judge` | session | big | high | `mergeDecided`, `fixDecided`, `passAsked`, `holdDecided` |
| `Change/FixFindings` | lane | big | high | `findingsFixed` |
| `Change/MergePr` | lane | normal | low | `prMerged`, `mergeRefused` |
| `Change/MarkWaiting` | lane | small | low | `markedWaiting` |
| `Change/VersionPr` | lane | normal | medium | `versionHandedBack`, `nothingToRelease` |
| `Change/MergeVersion` | session | normal | low | `versionMerged`, `versionRefused` |
| `Change/ConfirmRelease` | session | normal | medium | `versionsServed`, `publisherMissing`, `versionsNotServed`, `publishFailed` |
| `Change/RerunPublish` | session | small | low | `publishRerun` |
| `Change/HoldRelease` | session | normal | low | `releaseHeld` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 5415 lines of JSON; 3 process(es), 83 leaves (20 agent), 90 states with composites;
- library: 144 generated files, 55846 lines; 78 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Lane as Lane
  actor role_human as human
  participant Change as Change
  participant Change_agent as Change agent
  participant Lane_agent as Lane agent
  Followup->>Followup_agent: Collect (hub, request)
  Followup_agent-->>Followup: Collect_rounds, dropped, plan, rootRef, rootTicket, setAside
  Followup->>Followup_agent: Prepare (hub, plan, sessionBranch)
  Followup_agent-->>Followup: Prepare_rounds, lanes
  Followup->>Followup_agent: WriteBrief (lane-brief.md, hub, lanes, sentWriteBrief)
  Followup_agent-->>Followup: lane-brief.md, WriteBrief_rounds, sentWriteBrief
  Shared-->>Followup: Report reads done/*-version/waiting.md
  Shared-->>Followup: Report reads done/*/waiting.md
  Shared-->>Followup: Report reads lanes/*/waiting.md
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (repo, checkout, branch, deferredBugs, releaseMechanics, issues, laneBrief, hub)
      Note over Lane: Issues
      Lane->>role_human: AskBranch: asks askBranch
      role_human-->>Lane: answers askBranch
      loop each item of [vars.issue]
        Lane->>+Change: WorkIssue spawns Change (kind, key, issue, issueNote, repo, checkout, branch, deferredBugs, releaseMechanics, laneBrief, hub)
          Change->>Change_agent: Fix (lane.md, acceptedPr, branch, checkout, deferredBugs, filed, hub, issue, issueNote, repo)
          Change_agent-->>Change: Fix_rounds, acceptedPr, filed, headSha, humanSteps, newIssues, pr
          Change->>Change_agent: VersionPr (lane.md, checkout, releaseMechanics, repo, waiting)
          Change_agent-->>Change: VersionPr_rounds, acceptedPr, headSha, newPackages, pr
          Note over Change: Gate
          Change->>Change_agent: NameRisk (headSha, hub, issueNote, kind, pr)
          Change_agent-->>Change: NameRisk_rounds, earlierRecords, reviewAsk, reviewPasses, reviewedSha, risk
          Change->>Change_agent: Review (review.md, earlierRecords, headSha, hub, pr, repo, reviewAsk, reviewedSha, risk, sentReview)
          Change_agent-->>Change: review.md, Review_rounds, earlierRecords, reviewedSha, sentReview
          Change->>Change_agent: Judge (review.md, verdict.md, earlierRecords, filed, fixedFindings, headSha, hub, pr, reviewPasses, risk, sentJudge)
          Change_agent-->>Change: verdict.md, Judge_rounds, criticalOpen, decision, evidenceAsk, filed, fixedFindings, fixes, holdSteps, humanSteps, newIssues, reviewAsk, reviewPasses, sentJudge
          Change->>Change_agent: FixFindings (lane.md, verdict.md, checkout, fixes, headSha, hub, pr)
          Change_agent-->>Change: FixFindings_rounds, fixRecord, headSha
          Note over Change: again: Route —reverifyDue→ Review
          Note over Change: again: FixFindings —findingsFixed→ Route
          Note over Change: again: PassKind —fixesFirst→ FixFindings
          Note over Change: again: PassKind —evidenceOnly→ Review
          Change->>Change_agent: MarkWaiting (humanSteps, issue, kind, pr, waiting)
          Change_agent-->>Change: MarkWaiting_rounds, commentUrl, humanDue, waiting
          Change->>Shared: Handback writes done/*/row.md
          Change->>Shared: Handback writes done/*/release.md
          Change->>Shared: Handback writes done/*/fixed.md
          Change->>Shared: Handback writes done/*/filed.md
          Change->>Shared: Handback writes done/*/waiting.md
          Change->>Change_agent: MergePr (verdict.md, headSha, issue, pr)
          Change_agent-->>Change: MergePr_rounds, humanSteps, issueState, merged, mergedHead, recordUrl
          Change->>Change_agent: HoldRelease (checkout, humanSteps, newPackages, pr, releaseMechanics, releaseProblem, repo, waiting)
          Change_agent-->>Change: HoldRelease_rounds, commentUrl, humanDue, releaseComment, waiting
          Note over Change: Release
          Change->>Change_agent: MergeVersion (verdict.md, headSha, pr)
          Change_agent-->>Change: MergeVersion_rounds, humanSteps, mergeCommit, mergedHead, recordUrl, releaseProblem
          Change->>Change_agent: ConfirmRelease (acceptedRelease, filed, mergeCommit, pr, publishReruns, releaseMechanics, repo, rerunRecord)
          Change_agent-->>Change: ConfirmRelease_rounds, acceptedRelease, filed, humanSteps, newIssues, publishReruns, release, releaseProblem
          Change->>Change_agent: RerunPublish (humanSteps, pr, releaseMechanics, repo)
          Change_agent-->>Change: RerunPublish_rounds, rerunRecord
          Note over Change: again: RerunPublish —publishRerun→ ConfirmRelease
          Note over Change: again: VersionPr —versionHandedBack→ Gate
          Note over Change: again: Gate —passesSpent→ MarkWaiting
          Note over Change: again: Gate —holdDecided→ MarkWaiting
          Note over Change: again: Gate —nameRiskFailed→ MarkWaiting
          Note over Change: again: Gate —nameRiskCheckFailed→ MarkWaiting
          Note over Change: again: Gate —reviewFailed→ MarkWaiting
          Note over Change: again: Gate —reviewCheckFailed→ MarkWaiting
          Note over Change: again: Gate —judgeFailed→ MarkWaiting
          Note over Change: again: Gate —judgeCheckFailed→ MarkWaiting
          Note over Change: again: Gate —fixFindingsFailed→ MarkWaiting
          Note over Change: again: Gate —fixFindingsCheckFailed→ MarkWaiting
          Note over Change: again: MarkWaiting —markedWaiting→ Handback
          Note over Change: again: FixCheckFailed —fixCheckFailed→ MarkWaiting
          Note over Change: again: FixFailed —fixFailed→ MarkWaiting
          Note over Change: again: VersionPrCheckFailed —versionPrCheckFailed→ Handback
          Note over Change: again: VersionPrFailed —versionPrFailed→ Handback
          Note over Change: again: MergePr —prMerged→ Handback
          Note over Change: again: MergePr —mergeRefused→ MarkWaiting
          Note over Change: again: HoldRelease —releaseHeld→ Handback
          Note over Change: again: Release —versionRefused→ HoldRelease
          Note over Change: again: Release —versionsServed→ Handback
          Note over Change: again: Release —publisherMissing→ HoldRelease
          Note over Change: again: Release —versionsNotServed→ HoldRelease
          Note over Change: again: Release —publishFailedAgain→ HoldRelease
          Note over Change: again: Release —mergeVersionFailed→ HoldRelease
          Note over Change: again: Release —mergeVersionCheckFailed→ HoldRelease
          Note over Change: again: Release —confirmReleaseFailed→ HoldRelease
          Note over Change: again: Release —confirmReleaseCheckFailed→ HoldRelease
          Note over Change: again: Release —rerunPublishFailed→ HoldRelease
          Note over Change: again: Release —rerunPublishCheckFailed→ HoldRelease
          Note over Change: again: MarkWaitingCheckFailed —markWaitingCheckFailed→ Handback
          Note over Change: again: MarkWaitingFailed —markWaitingFailed→ Handback
          Note over Change: again: MergePrCheckFailed —mergePrCheckFailed→ MarkWaiting
          Note over Change: again: MergePrFailed —mergePrFailed→ MarkWaiting
          Note over Change: again: HoldReleaseCheckFailed —holdReleaseCheckFailed→ Handback
          Note over Change: again: HoldReleaseFailed —holdReleaseFailed→ Handback
        Change-->>-Lane: waitingOnHuman | resolved | released (WorkIssue joins)
      end
      Lane->>Lane_agent: CheckBranch (checkout, hub, issue, issueRef, notes, queue, repo, stopReason, workBranch)
      Lane_agent-->>Lane: CheckBranch_rounds, blocked, commentUrl, heldIssues, notes, openPr, queue
      Note over Lane: again: AskBranch —branchGiven→ PickIssue
      Note over Lane: again: AskBranch —noBranch→ PickIssue
      Note over Lane: again: WorkIssue —issueMerged→ PickIssue
      Note over Lane: again: IssuesBehind —noneLeft→ PickIssue
      Note over Lane: again: WorkIssueChildFailed —workIssueChildFailed→ CheckBranch
      Note over Lane: again: CheckBranch —prLeftOpen→ PickIssue
      Note over Lane: again: CheckBranch —noPrOpen→ PickIssue
      Note over Lane: again: CheckBranchCheckFailed —checkBranchCheckFailed→ PickIssue
      Note over Lane: again: CheckBranchFailed —checkBranchFailed→ PickIssue
      loop each item of [params.repo]
        Lane->>+Change: ReleaseRepo spawns Change (kind, key, issue, issueNote, repo, checkout, branch, deferredBugs, releaseMechanics, laneBrief, hub)
          Change->>Change_agent: Fix (lane.md, acceptedPr, branch, checkout, deferredBugs, filed, hub, issue, issueNote, repo)
          Change_agent-->>Change: Fix_rounds, acceptedPr, filed, headSha, humanSteps, newIssues, pr
          Change->>Change_agent: VersionPr (lane.md, checkout, releaseMechanics, repo, waiting)
          Change_agent-->>Change: VersionPr_rounds, acceptedPr, headSha, newPackages, pr
          Note over Change: Gate
          Change->>Change_agent: NameRisk (headSha, hub, issueNote, kind, pr)
          Change_agent-->>Change: NameRisk_rounds, earlierRecords, reviewAsk, reviewPasses, reviewedSha, risk
          Change->>Change_agent: Review (review.md, earlierRecords, headSha, hub, pr, repo, reviewAsk, reviewedSha, risk, sentReview)
          Change_agent-->>Change: review.md, Review_rounds, earlierRecords, reviewedSha, sentReview
          Change->>Change_agent: Judge (review.md, verdict.md, earlierRecords, filed, fixedFindings, headSha, hub, pr, reviewPasses, risk, sentJudge)
          Change_agent-->>Change: verdict.md, Judge_rounds, criticalOpen, decision, evidenceAsk, filed, fixedFindings, fixes, holdSteps, humanSteps, newIssues, reviewAsk, reviewPasses, sentJudge
          Change->>Change_agent: FixFindings (lane.md, verdict.md, checkout, fixes, headSha, hub, pr)
          Change_agent-->>Change: FixFindings_rounds, fixRecord, headSha
          Note over Change: again: Route —reverifyDue→ Review
          Note over Change: again: FixFindings —findingsFixed→ Route
          Note over Change: again: PassKind —fixesFirst→ FixFindings
          Note over Change: again: PassKind —evidenceOnly→ Review
          Change->>Change_agent: MarkWaiting (humanSteps, issue, kind, pr, waiting)
          Change_agent-->>Change: MarkWaiting_rounds, commentUrl, humanDue, waiting
          Change->>Shared: Handback writes done/*/row.md
          Change->>Shared: Handback writes done/*/release.md
          Change->>Shared: Handback writes done/*/fixed.md
          Change->>Shared: Handback writes done/*/filed.md
          Change->>Shared: Handback writes done/*/waiting.md
          Change->>Change_agent: MergePr (verdict.md, headSha, issue, pr)
          Change_agent-->>Change: MergePr_rounds, humanSteps, issueState, merged, mergedHead, recordUrl
          Change->>Change_agent: HoldRelease (checkout, humanSteps, newPackages, pr, releaseMechanics, releaseProblem, repo, waiting)
          Change_agent-->>Change: HoldRelease_rounds, commentUrl, humanDue, releaseComment, waiting
          Note over Change: Release
          Change->>Change_agent: MergeVersion (verdict.md, headSha, pr)
          Change_agent-->>Change: MergeVersion_rounds, humanSteps, mergeCommit, mergedHead, recordUrl, releaseProblem
          Change->>Change_agent: ConfirmRelease (acceptedRelease, filed, mergeCommit, pr, publishReruns, releaseMechanics, repo, rerunRecord)
          Change_agent-->>Change: ConfirmRelease_rounds, acceptedRelease, filed, humanSteps, newIssues, publishReruns, release, releaseProblem
          Change->>Change_agent: RerunPublish (humanSteps, pr, releaseMechanics, repo)
          Change_agent-->>Change: RerunPublish_rounds, rerunRecord
          Note over Change: again: RerunPublish —publishRerun→ ConfirmRelease
          Note over Change: again: VersionPr —versionHandedBack→ Gate
          Note over Change: again: Gate —passesSpent→ MarkWaiting
          Note over Change: again: Gate —holdDecided→ MarkWaiting
          Note over Change: again: Gate —nameRiskFailed→ MarkWaiting
          Note over Change: again: Gate —nameRiskCheckFailed→ MarkWaiting
          Note over Change: again: Gate —reviewFailed→ MarkWaiting
          Note over Change: again: Gate —reviewCheckFailed→ MarkWaiting
          Note over Change: again: Gate —judgeFailed→ MarkWaiting
          Note over Change: again: Gate —judgeCheckFailed→ MarkWaiting
          Note over Change: again: Gate —fixFindingsFailed→ MarkWaiting
          Note over Change: again: Gate —fixFindingsCheckFailed→ MarkWaiting
          Note over Change: again: MarkWaiting —markedWaiting→ Handback
          Note over Change: again: FixCheckFailed —fixCheckFailed→ MarkWaiting
          Note over Change: again: FixFailed —fixFailed→ MarkWaiting
          Note over Change: again: VersionPrCheckFailed —versionPrCheckFailed→ Handback
          Note over Change: again: VersionPrFailed —versionPrFailed→ Handback
          Note over Change: again: MergePr —prMerged→ Handback
          Note over Change: again: MergePr —mergeRefused→ MarkWaiting
          Note over Change: again: HoldRelease —releaseHeld→ Handback
          Note over Change: again: Release —versionRefused→ HoldRelease
          Note over Change: again: Release —versionsServed→ Handback
          Note over Change: again: Release —publisherMissing→ HoldRelease
          Note over Change: again: Release —versionsNotServed→ HoldRelease
          Note over Change: again: Release —publishFailedAgain→ HoldRelease
          Note over Change: again: Release —mergeVersionFailed→ HoldRelease
          Note over Change: again: Release —mergeVersionCheckFailed→ HoldRelease
          Note over Change: again: Release —confirmReleaseFailed→ HoldRelease
          Note over Change: again: Release —confirmReleaseCheckFailed→ HoldRelease
          Note over Change: again: Release —rerunPublishFailed→ HoldRelease
          Note over Change: again: Release —rerunPublishCheckFailed→ HoldRelease
          Note over Change: again: MarkWaitingCheckFailed —markWaitingCheckFailed→ Handback
          Note over Change: again: MarkWaitingFailed —markWaitingFailed→ Handback
          Note over Change: again: MergePrCheckFailed —mergePrCheckFailed→ MarkWaiting
          Note over Change: again: MergePrFailed —mergePrFailed→ MarkWaiting
          Note over Change: again: HoldReleaseCheckFailed —holdReleaseCheckFailed→ Handback
          Note over Change: again: HoldReleaseFailed —holdReleaseFailed→ Handback
        Change-->>-Lane: waitingOnHuman | resolved | released (ReleaseRepo joins)
      end
      Lane->>Shared: HandBackLane writes lanes/*/waiting.md
      Note over Lane: again: ReleaseRepo —repoReleased→ HandBackLane
      Note over Lane: again: ReleaseRepo —releaseWaits→ HandBackLane
      Note over Lane: again: ReleaseRepoChildFailed —releaseRepoChildFailed→ HandBackLane
    Lane-->>-Followup: waitingOnHuman | resolved (Lanes joins)
  end
  Shared-->>Followup: Gather reads done/*-version/filed.md
  Shared-->>Followup: Gather reads done/*-version/fixed.md
  Shared-->>Followup: Gather reads done/*-version/release.md
  Shared-->>Followup: Gather reads done/*-version/waiting.md
  Shared-->>Followup: Gather reads done/*/filed.md
  Shared-->>Followup: Gather reads done/*/fixed.md
  Shared-->>Followup: Gather reads done/*/row.md
  Shared-->>Followup: Gather reads done/*/waiting.md
  Shared-->>Followup: Gather reads lanes/*/waiting.md
  Note over Followup: HandOff
  Followup->>Followup_agent: Checkpoint (checkpoint.md, hub, rootTicket, stopped)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: JudgeNote (checkpoint.md, handoff.md, hub, sentJudgeNote, stopped)
  Followup_agent-->>Followup: handoff.md, JudgeNote_rounds, sentJudgeNote
  Followup->>Followup_agent: PublishNote (handoff.md, hub, rootTicket, sessionBranch, stopped)
  Followup_agent-->>Followup: PublishNote_rounds, acceptedNoteUrl, noteUrl
  Followup->>Followup_agent: FlagRoot (checkpoint.md, hub, rootTicket, stopped)
  Followup_agent-->>Followup: FlagRoot_rounds, flagRecord
  Note over Followup: again: Checkpoint —checkpointed→ JudgeNote
  Note over Followup: again: CheckpointCheckFailed —checkpointCheckFailed→ JudgeNote
  Note over Followup: again: CheckpointFailed —checkpointFailed→ JudgeNote
  Note over Followup: again: PublishNote —notePublished→ Blocked
  Note over Followup: again: JudgeNoteCheckFailed —judgeNoteCheckFailed→ Blocked
  Note over Followup: again: JudgeNoteFailed —judgeNoteFailed→ Blocked
  Note over Followup: again: PublishNoteCheckFailed —publishNoteCheckFailed→ Blocked
  Note over Followup: again: PublishNoteFailed —publishNoteFailed→ Blocked
  Note over Followup: again: CollectFailed —collectFailed→ Report
  Note over Followup: again: PrepareFailed —prepareFailed→ Gather
  Note over Followup: again: Lanes —allMerged→ Gather
  Note over Followup: again: Lanes —someWaiting→ Gather
  Note over Followup: again: WriteBriefCheckFailed —writeBriefCheckFailed→ Gather
  Note over Followup: again: WriteBriefFailed —writeBriefFailed→ Gather
  Note over Followup: again: LanesChildFailed —lanesChildFailed→ Gather
  Note over Followup: again: HandOff —noFlagDue→ Report
  Note over Followup: again: HandOff —labelled→ Report
  Note over Followup: again: HandOff —waitingCommented→ Report
  Note over Followup: again: HandOff —flagRootFailed→ Report
  Note over Followup: again: HandOff —flagRootCheckFailed→ Report
```

