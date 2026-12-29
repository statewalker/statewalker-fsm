# RESULT

Verified with stand-ins, no real agent tried: 4 process(es) compiled by the Formalize3 compiler from `model.json` (7821 lines) into 158 files (74232 lines). 83 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Lane, PullRequest, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: PostNote.notePosted "The note is committed and linked." joins two facts ("and linked"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 73 pairs, 21 covering routes; Lane 41 pairs, 16 covering routes; PullRequest 66 pairs, 21 covering routes; Release 34 pairs, 12 covering routes; 46 ms)
cases: ok (85 table leaves, 31684 cases, 89 from cases.json; 6141 ms)
  warning   NO CASE Lane/OthersBusy: askedLongEnough: no case makes its rule hold (when true && (has(vars.askRounds) ? int(vars.askRounds) : 0) >= 96); unproved: the witness route's data could not be built (Lane/NextIssue: the simulated data takes issueReady, not branchBlocked (the route's earlier inputs decide it))
  unreached Lane/OthersBusy: rule 2 (askedLongEnough) never holds in 225 cases
  paths-needed: 82 crossings, 57 covered, 25 no path checks; keep 7 of 83 paths: brief-failed, lane-assess-given-up-twice-waiting-on-human, lane-branch-name-no-branch-waiting-on-human, post-note-failed, pull-request-difference-pass-no-pass-left-waiting-on-human, real-release-publish-served, release-brand-new-first-publish-elsewhere
  NEEDED      Followup: parameter checkout of Lane (Lanes → Lane/Gate): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (Lanes → Lane/Enter): no path checks it where it is used
  NEEDED      Followup: parameter startBranch of Lane (Lanes → Lane/Enter): no path checks it where it is used
  NEEDED      Followup: parameter startBlocked of Lane (Lanes → Lane/Enter): no path checks it where it is used
  NEEDED      Followup: parameter problem of Lane (Lanes → Lane/Enter): no path checks it where it is used
  NEEDED      Followup: parameter home of Lane (Lanes → Lane/Gate): no path checks it where it is used
  NEEDED      Followup: parameter others of Lane (Lanes → Lane/SeeOthers): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Release (Releases → Release/Gate): no path checks it where it is used
  NEEDED      Followup: parameter anyMerged of Release (Releases → Release/Enter): no path checks it where it is used
  NEEDED      Followup: parameter missingLower of Release (Releases → Release/Enter): no path checks it where it is used
  NEEDED      Followup: parameter home of Release (Releases → Release/Gate): no path checks it where it is used
  NEEDED      Lane: var sendBacks (NextIssue, Assess → Assess): no path checks it where it is used
  NEEDED      Lane: var askRounds (BranchName, OthersBusy → OthersBusy): no path checks it where it is used
  NEEDED      Lane: var pullRequest (Work → Gate, GateChildFailed): no path checks it where it is used
  NEEDED      Lane: var head (Work → Gate): no path checks it where it is used
  NEEDED      Lane: var risk (Work → Gate): no path checks it where it is used
  NEEDED      Lane: file others.md (SeeOthers → OthersBusy): no path checks it where it is used
  NEEDED      Lane: parameter head of PullRequest (Gate → PullRequest/Enter): no path checks it where it is used
  NEEDED      Lane: parameter landing of PullRequest (Gate → PullRequest/Enter, PullRequest/Landing): no path checks it where it is used
  NEEDED      PullRequest: var verdict (Judge → AfterFix): no path checks it where it is used
  NEEDED      PullRequest: var findings (Judge → AfterCritical): no path checks it where it is used
  NEEDED      PullRequest: var status (Landing, LaneMerge, SessionMerge, PostWaiting, PostWaitingStopped → Result, Close): no path checks it where it is used
  NEEDED      Release: var newPackages (VersionPull → BrandNew): no path checks it where it is used
  NEEDED      Release: parameter head of PullRequest (Gate → PullRequest/Enter): no path checks it where it is used
  NEEDED      Release: parameter landing of PullRequest (Gate → PullRequest/Enter, PullRequest/Landing): no path checks it where it is used
  branches: 42 decision branches, 19 taken by a path
  BRANCH      Followup/AnyWaiting:someWaiting: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/Enter:cannotStart: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/NextIssue:needsWaiting: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/NextIssue:needsRelease: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/OthersBusy:othersFinished: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/OthersBusy:askedLongEnough: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/OthersBusy:othersWorking: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Enter:issuePull: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Enter:versionPull: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/AfterCritical:passesSpent: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/AfterCritical:passLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/AfterFix:criticalFixed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/AfterFix:plainFixed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Landing:byLane: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Landing:bySession: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Landing:held: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/DifferencePass:noPassLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/DifferencePass:differenceToReview: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Close:merged: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Close:cleared: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      PullRequest/Close:waiting: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/Enter:nothingMerged: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/Enter:lowerMissing: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       brief-failed (workStopped)
PASS       brief-stopped (workStopped)
PASS       checkpoint-failed (resolved)
PASS       checkpoint-revised (resolved)
PASS       checkpoint-stopped (resolved)
PASS       collect-collected-in-layers-work-layers-left-held-freed (waitingOnHuman)
PASS       collect-failed (workStopped)
PASS       collect-revised-publish-resolved (resolved)
PASS       draft-note-failed (resolved)
PASS       draft-note-stopped (resolved)
PASS       lane-assess-given-up-twice-waiting-on-human (waitingOnHuman)
PASS       lane-assess-guidance-spent-waiting-on-human (waitingOnHuman)
PASS       lane-assess-revise (resolved)
PASS       lane-assess-stopped-assess-stopped-twice-waiting-on-human (waitingOnHuman)
PASS       lane-branch-name-no-branch-waiting-on-human (waitingOnHuman)
PASS       lane-park-revise-waiting-on-human (waitingOnHuman)
PASS       lane-park-stopped-park-stopped-twice-waiting-on-human (waitingOnHuman)
PASS       lane-work-claimed-elsewhere-twice (resolved)
PASS       lane-work-revise (resolved)
PASS       lane-work-stopped-work-stopped-twice-waiting-on-human (waitingOnHuman)
PASS       lane-work-stuck (resolved)
PASS       nothing-to-do (nothingToDo)
PASS       post-note-failed (resolved)
PASS       post-note-note-posted (resolved)
PASS       post-note-revised (resolved)
PASS       post-note-stopped (resolved)
PASS       prepare-check-failed (workStopped)
PASS       prepare-failed (workStopped)
PASS       pull-request-after-critical-pass-left-twice (resolved)
PASS       pull-request-after-critical-passes-spent-elsewhere (waitingOnHuman)
PASS       pull-request-after-critical-passes-spent-waiting-on-human (waitingOnHuman)
PASS       pull-request-after-fix-plain-fixed-twice (resolved)
PASS       pull-request-compare-keeps-moving-elsewhere (waitingOnHuman)
PASS       pull-request-compare-keeps-moving-waiting-on-human (waitingOnHuman)
PASS       pull-request-compare-revise (resolved)
PASS       pull-request-compare-same-change-twice (resolved)
PASS       pull-request-compare-stopped-compare-stopped-elsewhere (waitingOnHuman)
PASS       pull-request-compare-stopped-compare-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-difference-pass-difference-to-review-twice (resolved)
PASS       pull-request-difference-pass-no-pass-left-elsewhere (waitingOnHuman)
PASS       pull-request-difference-pass-no-pass-left-waiting-on-human (waitingOnHuman)
PASS       pull-request-fix-cannot-fix-elsewhere (waitingOnHuman)
PASS       pull-request-fix-cannot-fix-waiting-on-human (waitingOnHuman)
PASS       pull-request-fix-revise (resolved)
PASS       pull-request-fix-stopped-fix-stopped-elsewhere (waitingOnHuman)
PASS       pull-request-fix-stopped-fix-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-judge-revise (resolved)
PASS       pull-request-judge-stopped-judge-stopped-elsewhere (waitingOnHuman)
PASS       pull-request-judge-stopped-judge-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-lane-merge-not-mergeable-waiting-on-human (waitingOnHuman)
PASS       pull-request-lane-merge-revise (resolved)
PASS       pull-request-lane-merge-stopped-lane-merge-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-post-waiting-revise-elsewhere (waitingOnHuman)
PASS       pull-request-post-waiting-revise-waiting-on-human (waitingOnHuman)
PASS       pull-request-post-waiting-stopped-post-waiting-stopped-elsewhere (waitingOnHuman)
PASS       pull-request-post-waiting-stopped-post-waiting-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-refresh-cannot-refresh-elsewhere (waitingOnHuman)
PASS       pull-request-refresh-cannot-refresh-waiting-on-human (waitingOnHuman)
PASS       pull-request-refresh-revise (resolved)
PASS       pull-request-refresh-stopped-refresh-stopped-elsewhere (waitingOnHuman)
PASS       pull-request-refresh-stopped-refresh-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-review-revise (resolved)
PASS       pull-request-review-stopped-review-stopped-elsewhere (waitingOnHuman)
PASS       pull-request-review-stopped-review-stopped-waiting-on-human (waitingOnHuman)
PASS       pull-request-session-merge-not-mergeable-elsewhere (waitingOnHuman)
PASS       pull-request-session-merge-revise (resolved)
PASS       pull-request-session-merge-stopped-session-merge-stopped-elsewhere (waitingOnHuman)
PASS       release-brand-new-first-publish-elsewhere (waitingOnHuman)
PASS       release-publish-no-trusted-publisher-elsewhere (waitingOnHuman)
PASS       release-publish-not-served-elsewhere (waitingOnHuman)
PASS       release-publish-revise (resolved)
PASS       release-publish-served (resolved)
PASS       release-publish-still-failing-elsewhere (waitingOnHuman)
PASS       release-publish-stopped-publish-stopped-elsewhere (waitingOnHuman)
PASS       release-tell-human-revise-elsewhere (waitingOnHuman)
PASS       release-tell-human-stopped-tell-human-stopped-elsewhere (waitingOnHuman)
PASS       release-version-pull-new-package-found-elsewhere (waitingOnHuman)
PASS       release-version-pull-revise (resolved)
PASS       release-version-pull-stopped-version-pull-stopped-elsewhere (waitingOnHuman)
PASS       releases-release-left (waitingOnHuman)
PASS       resolved (resolved)
PASS       work-stopped (workStopped)
  unproved  Followup: 23 of 73 pair(s) no path's trace takes, each on a covering route: Work/Lanes:childFailed, Work/LanesChildFailed:lanesChildFailed, Work/FindFailedLanes:failedLanesListed, Release/Releases:childFailed, Work/SettleFailedLanes:lanesSettled, Work/SettleFailedLanes:revise, Work/SettleFailedLanes:failed, Release/ReleasesChildFailed:releasesChildFailed, Work/SettleFailedLanesStopped:settleFailedLanesStopped, Release/FindFailedReleases:failedReleasesListed, Work/SettleFailedLanes:checkFailed, Release/SettleFailedReleases:releasesSettled …
  unproved  Lane: 12 of 41 pair(s) no path's trace takes, each on a covering route: Enter:cannotStart, Park:checkFailed, BranchName:noAnswerYet, BranchName:reask, Gate:childFailed, SeeOthers:othersSeen, GateChildFailed:gateChildFailed, Issue/Work:checkFailed, OthersBusy:othersFinished, OthersBusy:askedLongEnough, OthersBusy:othersWorking, Issue/Assess:checkFailed
  unproved  PullRequest: 8 of 66 pair(s) no path's trace takes, each on a covering route: Gate/Review:checkFailed, Gate/Judge:checkFailed, Gate/Fix:checkFailed, PostWaiting:checkFailed, Merge/LaneMerge:checkFailed, Merge/SessionMerge:checkFailed, Merge/Refresh:checkFailed, Merge/Compare:checkFailed
  unproved  Release: 6 of 34 pair(s) no path's trace takes, each on a covering route: Enter:lowerMissing, Ship/Gate:childFailed, TellHuman:checkFailed, Ship/GateChildFailed:gateChildFailed, Ship/VersionPull:checkFailed, Ship/Publish:checkFailed
(the paths a deadline ends, the timers shortened:)
PASS       lane-branch-name-no-answer-yet-late-waiting-on-human (waitingOnHuman)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `lane-branch-name-no-answer-yet-late-waiting-on-human`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Followup/SettleFailedLanes: no generated path sends lanesSettled (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/SettleFailedReleases: no generated path sends releasesSettled (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/AnyWaiting: no generated path sends someWaiting (a path made for it stops: AnyWaiting sends noneWaiting, not someWaiting): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: Followup/Flag (no generated path sends ticketLabelled, wayfinderCommented); Followup/FlagStopped (no generated path sends flagStopped)
COVER   Followup/LanesChildFailed: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/SettleFailedLanesStopped: no generated path sends settleFailedLanesStopped (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/ReleasesChildFailed: no generated path sends releasesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Followup/SettleFailedReleasesStopped: no generated path sends settleFailedReleasesStopped (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/Enter: no generated path sends cannotStart (a path made for it stops: Lanes: Lane never sends Enter:cannotStart): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/OthersBusy: no generated path sends askedLongEnough, othersWorking (askedLongEnough: a path made for it stops: Lanes: Lane never sends OthersBusy:askedLongEnough; othersWorking: a path made for it stops: Lanes: Lane never sends OthersBusy:othersWorking): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Lane/GateChildFailed: no generated path sends gateChildFailed (a path made for it stops: Lanes: Lane never sends GateChildFailed:gateChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Release/GateChildFailed (no generated path sends gateChildFailed)
COVER   Release/Enter: no generated path sends lowerMissing (a path made for it stops: Releases: Release never sends Enter:lowerMissing): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
EVENT   Followup/Collect: nothingToWork → the end nothingToDo: sent as nothingToDo
EVENT   Followup/Stopped: told → the end workStopped: sent as workStopped
EVENT   Lane/Report: reported → the end laneFinished: sent as laneFinished
EVENT   Release/Close: published → the end released: sent as released
EVENT   Release/Close: nothingReleased → the end nothingToRelease: sent as nothingToRelease
EVENT   Release/Close: releaseHeld → the end releaseWaiting: sent as releaseWaiting
```

## Acceptance criteria nothing proves

- `Lane/Work`: The fix has a test written before it.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 5 | 3 | 0 |
| 1 | results | 8 | 4 | 0 |
| 1 | words | 6 | 2 | 0 |
| 2 | bounds | 1 | 1 | 0 |
| 2 | results | 0 | 0 | 0 |
| 2 | words | 0 | 1 | 0 |

Sent to the writer:

- critical `Followup/Collect`: `collected` and `collectedInLayers` require `size(outputs.setAside) > 0`. When every named issue is open, unclaimed and not a duplicate, which is the usual case, a truthful answer is refused until the rounds run out. The run then ends `workStopped` with no lane started, unless the agent invents a set-aside issue. (it says: "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason.") Suggested: Drop `size(outputs.setAside) > 0` from both conditions and keep `has(outputs.setAside)`, so an empty list is accepted.
- critical `Lane/Issue/Work`: `handedBack` and `stuck` require `size(outputs.found) > 0`, so a lane must have filed at least one out-of-scope issue for every issue it works. A normal fix with green CI and nothing filed is refused, goes to WorkStopped, and the issue is parked as Waiting on human with the branch marked blocked, unless the agent invents or files a needless issue. (it says: "**Problems outside an issue's scope**, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check.") Suggested: Drop `size(outputs.found) > 0` from both events, so an empty list is accepted.
- critical `PullRequest/Gate/Judge`: All four verdicts require `size(outputs.filedNow) > 0` and `size(outputs.findings) > 0`. A review with nothing outside the pull request's scope, or with no finding at all, cannot be given `mergeNow`, so Judge exhausts its rounds and the clean pull request is left open Waiting on human. That also blocks its lane's branch, or holds up the release. (it says: "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue.") Suggested: Accept an empty `filedNow` in all four events, and an empty `findings` for `mergeNow`.
- low `PullRequest/Gate/Fix and PullRequest/Merge/Refresh`: Fix and Refresh run in the shared container beside other lanes and reviewers but get neither the lane brief nor the rules on own ports and on stopping only their own processes. Refresh also has no flake rules, so it may kill a neighbour's process by name, collide on a port, or push an empty commit to re-trigger CI. (it says: "stop only processes you started yourself, never by name;") Suggested: Add the port and process rules to Fix.md and Refresh.md, and the flake rules to Refresh.md.
- low `Followup/Collect and Followup/Release/NextLayer`: `laneOrder` keeps the order the agent returned, no check requires it to be sorted by layer, and NextLayer takes the layer of the first unreleased entry rather than the lowest. If Collect lists a higher-layer repository first, it is released before the lower one, and its `missingLower` is read before the lower release exists. (it says: "so lower layers merge and release first") Suggested: Have NextLayer pick the minimum layer among unreleased repositories, or have Collect's check require the lanes in ascending layer order.
- critical `Followup/Collect`: `collected` and `collectedInLayers` require `size(outputs.setAside) > 0`, so a set in which every issue is open, unclaimed and unique is refused. After three rounds the run ends `workStopped`, unless the agent invents a set-aside entry that then appears in the report. (it says: "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason.") Suggested: Keep `has(outputs.setAside)` and drop the size condition on both events.
- critical `Lane/Issue/Work`: `handedBack` and `stuck` require `size(outputs.found) > 0`, so a lane that filed no new issue is refused. The issue is parked as "Work stopped" with the branch blocked and its green pull request never gated, or the lane names a filed issue that does not exist and the hand-off lists it. (it says: "**Problems outside an issue's scope**, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check.") Suggested: Accept an empty `found` on both events.
- critical `PullRequest/Gate/Judge`: All four events require non-empty `findings` and `filedNow`. A clean review, or any review with nothing outside scope, is refused until `JudgeStopped` leaves the pull request waiting on the human (version pull requests too), or the session invents findings or filed issues that go into the record and report. (it says: "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue.") Suggested: Accept an empty `filedNow` on all four events and empty `findings` on `mergeNow`.
- high `PullRequest/Gate`: `home` is never passed to Lane or PullRequest. The reviewer is told to follow REVIEWER-BRIEF.md, and the session to judge by docs/process/merging.md, but neither is told where they are (the checkout is the changed repository), so the gate runs without the brief, rubric or record format. (it says: "Launch **one fresh reviewer** in the background with [REVIEWER-BRIEF.md](REVIEWER-BRIEF.md).") Suggested: Pass `home` through Lane and Release into PullRequest, and list it as an input of Review and Judge.
- medium `Lane/Issue/WorkStopped`: WorkStopped and AssessStopped park the issue with `pr: ""` even when `openPr` names a pull request left open (from a stuck visit), so the comment and table say there is none. They also set `blocked` when nothing is open, and BranchName then tells the human that an open pull request blocks the branch. (it says: "If no pull request is open, the lane goes on to its next issue; if one is open, the blocked-branch rule applies.") Suggested: Carry `vars.openPr` into `pr`, and have the step say to check for an open pull request; set `blocked` only when one is open or cannot be ruled out, and word BranchName's step accordingly.
- low `Followup/HandOff/Status`: "Gate findings fixed before merging" lists `fixed` from every pull request, including those that ended `waiting` or `cleared`. The report then presents fixes on unmerged pull requests as merged work. (it says: "the gate findings that were fixed before merging;") Suggested: List under that heading only pulls with status `merged`, or label the others as not merged.
- low `PullRequest/PostWaitingStopped`: When PostWaiting gives no result, and likewise in SettleFailedLanesStopped and SettleFailedReleasesStopped, the step does not say that the Waiting on human comment may be missing. The report reads as if the issue or pull request carries it. (it says: "or left open with `Waiting on human` on its issue") Suggested: Append "(no comment could be posted)" to the step, as ParkStopped and TellHumanStopped do.
- low `PullRequest/Gate/Judge`: A later review pass covers only the fix diff, and Judge is not told to keep the earlier rows when it rewrites verdict.md. The record posted at merge can then lack the critical finding and fix from the earlier pass. (it says: "with the earlier records attached") Suggested: Tell Judge to keep every earlier record row in verdict.md and add the new ones.
- critical `Followup/Collect`: `collected` and `collectedInLayers` require `size(outputs.setAside) > 0`, so the normal answer 'nothing set aside' is refused, and the prompt's listed check does not mention this. When every named issue is workable, Collect fails its three rounds and the run ends `workStopped` with no lane started, unless the agent invents a set-aside issue. (it says: "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason.") Suggested: Drop the `size(outputs.setAside) > 0` condition from `collected` and `collectedInLayers`, keeping `has(outputs.setAside)`.
- critical `PullRequest/Judge`: Every Judge event requires `size(outputs.filedNow) > 0` and `size(outputs.findings) > 0`, so a clean review, or one with no out-of-scope problem to file, cannot be answered. After three refusals `judgeStopped` leaves a sound pull request open as Waiting on human and blocks the lane's branch, unless the agent invents findings or issues. (it says: "**Problems outside an issue's scope**, found by a lane or a reviewer, become new issues in the project's own tracker, after a duplicate check.") Suggested: Allow an empty `filedNow` on all four events and empty `findings` on `mergeNow`.
- critical `Lane/Work`: `handedBack` and `stuck` require `size(outputs.found) > 0`, so a lane that filed no new issue, the usual case, can report neither a green pull request nor why it is stuck. After three refusals `workStopped` parks the issue without its pull request or stuckNote and sets `blocked`, so the lane asks for another branch name. (it says: "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green.") Suggested: Remove `size(outputs.found) > 0` from both events, keeping `has(outputs.found)`.
- high `Lane/BranchName`: The branch-name question expires after an invented 4 hours, even while other lanes or releases are still running. BranchNameLate then parks all remaining issues, and a name the human gives later, before the hand-off, is never used. (it says: "Ask the human for another branch name before starting the rest of that lane") Suggested: Keep the question open until everything else is finished (answers.md: only then do the issues end Waiting on human, and an answer before the hand-off continues the item).
- medium `Lane/AssessStopped`: AssessStopped does not read `openPr`: it parks the issue with an empty `pr` and sets `blocked` to true even when no pull request is open. An open one is then missing from the comment and the report. With none open, the human is told 'an open pull request blocks the branch' and, without an answer, the remaining issues are parked. WorkStopped also drops a known `openPr` from `pr`. (it says: "A pull request left open blocks the branch.") Suggested: Put `vars.openPr` in `pr` in both stopped states, and in AssessStopped set `blocked` to `vars.openPr != ""`.
- medium `PullRequest/Judge`: After a critical fix or a changed refresh, Judge rewrites verdict.md from a review.md that covers only the diff, and nothing tells it to keep the earlier rows. The record LaneMerge or SessionMerge posts can then omit the critical finding and what was fixed. (it says: "for each fix, the exact record row and the `<!-- gate: ... -->` line") Suggested: Tell Judge to carry all earlier record rows and their fixes into the new verdict.md.
- low `Lane/OthersBusy`: `askRounds` is never reset: neither `branchNamed`, `MarkWorking` nor `NextIssue` sets it back. If the same lane is blocked a second time, the rounds of the first wait still count, so its remaining issues can be parked far sooner than the backstop allows, while other lanes still work. (it says: "Yes, parking is the right destination, but only as a safety backstop against waiting for ever; 96 rounds is not a deadline the process sets.") Suggested: Set `askRounds` to 0 in the `set` of BranchName's `branchNamed` event.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Lane/BranchName`: The question expires after 4 hours, whatever the other lanes are doing. If they are still working, BranchNameLate parks all remaining issues early, and a name the human gives afterwards, still before the hand-off, can no longer be used. (it says: "If there is still no name when everything else is finished, the three issues end Waiting on human, with the branch name as the step needed, and the run goes to hand-off.") Suggested: Keep the question open until all other work of the run is finished, and only then park the remaining issues, instead of using a fixed 4h deadline.
- medium `Followup/HandOff/HasRoot`: When the human gave a list, `listOnly` goes straight to Report, and DraftNote exists only inside Ticket. No handoff note is then written or committed, even when the issues cannot hold what is left. (it says: "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left") Suggested: Run DraftNote and commit its note on the list-only route too, skipping only the root ticket's checkpoint, link and flag.
- low `Lane/BranchName`: `branchNamed` only rejects the current branch name. After a second blocking in one lane, the human can give the first blocked branch again, and Work then restarts it from origin/main and force-pushes over its still open pull request. (it says: "never restart the branch over an open pull request") Suggested: Keep the list of blocked branch names of the lane and refuse any of them.
- medium `PullRequest/Merge`: When LaneMerge gives no result after actually merging (likewise GateChildFailed after a merge), nothing reads GitHub. The issue is recorded as waiting with its pull request "open", it does not count for `anyMerged`, and if it was the repository's only merge the release is reported as nothing to release. (it says: "Yes. Once no more of its issues can move, what has merged is released through the version pull request") Suggested: On these stopped routes, check on GitHub whether the pull request merged, and record a merged one as merged.
- medium `PullRequest/Gate/Fix`: Fix is told to file CI flakes in the project's tracker but has no output for the issues filed, and Refresh has neither. An issue filed there is missing from the report, the Progress comment and the handoff note. (it says: "every issue filed along the way;") Suggested: Give Fix and Refresh a list of issues filed and add it to the pull request's `filed`.
- medium `Followup/HandOff/HasRoot`: With a list of references (`listOnly`) the run goes straight to Report and never considers a handoff note. What the issues cannot hold, such as a branch name or set-aside items, is then left in no committed note. (it says: "Write a handoff note in its subject's `handoffs/` folder only when the issues can't hold what is left") Suggested: Run DraftNote and commit the note on the `listOnly` route too, skipping only the root-ticket comments and label.
- low `PullRequest/Merge/Landing`: On `held` (a version pull request with a brand-new package) the run ends `cleared` without posting verdict.md anywhere. Whoever merges it after the first publish finds no gate record. (it says: "Run the gate on it like any other pull request.") Suggested: Post the record on the pull request before ending `cleared`.
- medium `Lane/BranchName`: Only the current branch is remembered, and the answer is refused only when it equals it. After branch A is blocked, the human names B, and B is blocked too, answering A is accepted, and Work restarts and force-pushes A over its still-open pull request. (it says: "never restart the branch over an open pull request.") Suggested: Keep the list of blocked branches, carried into the resumed pass, and refuse any name in it.
- low `Lane/NextIssue`: When the human declines the branch name (or it expires) while issues are held for a lower release, the resumed pass starts with `blocked` true and nothing records the refusal. The same question is asked again for the same repository and branch, holding the layer for up to another 4 hours. Suggested: Carry the refusal in the lane result and, on the resumed pass, park the held issues without asking again, or say in the new question that they are newly freed issues.
- medium `Lane/SeeOthers`: A lane counts as finished only when it has written `lanes/<lane>.json` or marked itself `asking`, and a lane child that failed does neither. A lane blocked on a branch name therefore reads the failed lane as still working, even after every other lane is done. It asks every 15 minutes through all 96 rounds (about 24 hours), so the 96-round backstop acts as the deadline and holds back the releases and the hand-off. (it says: "The normal trigger stays: no branch name when everything else is finished.") Suggested: Make a failed lane count as finished for the waiting lanes, or have lanes hand blocked issues back and ask for the branch name in Followup once every lane child has settled.
- medium `Lane/SeeOthers`: A sibling lane marked `asking` counts as not working even while its own question is still open and fresh. If lane A asks at minute 0 and lane B at minute 10, A times out at minute 15, parks all its issues and withdraws its question. The human can still answer B, which then works on for hours, while a branch name for A can no longer be given. The other six words findings of the last review are put right, apart from this gap in the fix for the branch-name wait. (it says: "If there is still no name when everything else is finished, the three issues end Waiting on human, with the branch name as the step needed, and the run goes to hand-off.") Suggested: Count an asking sibling as not working only after its own question has gone unanswered for a round, for example by marking the lane `unanswered` on `noAnswerYet` and having SeeOthers exclude only that mark, so two idle blocked lanes still do not wait for each other.

## Findings

- untested `cover:Followup/SettleFailedLanes`: no generated path sends lanesSettled (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/SettleFailedReleases`: no generated path sends releasesSettled (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/AnyWaiting`: no generated path sends someWaiting (a path made for it stops: AnyWaiting sends noneWaiting, not someWaiting): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: Followup/Flag (no generated path sends ticketLabelled, wayfinderCommented); Followup/FlagStopped (no generated path sends flagStopped)
- untested `cover:Followup/LanesChildFailed`: no generated path sends lanesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/SettleFailedLanesStopped`: no generated path sends settleFailedLanesStopped (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/ReleasesChildFailed`: no generated path sends releasesChildFailed (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Followup/SettleFailedReleasesStopped`: no generated path sends settleFailedReleasesStopped (no way there whose decisions agree): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/Enter`: no generated path sends cannotStart (a path made for it stops: Lanes: Lane never sends Enter:cannotStart): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/OthersBusy`: no generated path sends askedLongEnough, othersWorking (askedLongEnough: a path made for it stops: Lanes: Lane never sends OthersBusy:askedLongEnough; othersWorking: a path made for it stops: Lanes: Lane never sends OthersBusy:othersWorking): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Lane/GateChildFailed`: no generated path sends gateChildFailed (a path made for it stops: Lanes: Lane never sends GateChildFailed:gateChildFailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Release/GateChildFailed (no generated path sends gateChildFailed)
- untested `cover:Release/Enter`: no generated path sends lowerMissing (a path made for it stops: Releases: Release never sends Enter:lowerMissing): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- unchecked `needed:Followup`: parameter checkout of Lane (Lanes → Lane/Gate): no path checks it where it is used
- unchecked `needed:Followup`: parameter issues of Lane (Lanes → Lane/Enter): no path checks it where it is used
- unchecked `needed:Followup`: parameter startBranch of Lane (Lanes → Lane/Enter): no path checks it where it is used
- unchecked `needed:Followup`: parameter startBlocked of Lane (Lanes → Lane/Enter): no path checks it where it is used
- unchecked `needed:Followup`: parameter problem of Lane (Lanes → Lane/Enter): no path checks it where it is used
- unchecked `needed:Followup`: parameter home of Lane (Lanes → Lane/Gate): no path checks it where it is used
- unchecked `needed:Followup`: parameter others of Lane (Lanes → Lane/SeeOthers): no path checks it where it is used
- unchecked `needed:Followup`: parameter checkout of Release (Releases → Release/Gate): no path checks it where it is used
- unchecked `needed:Followup`: parameter anyMerged of Release (Releases → Release/Enter): no path checks it where it is used
- unchecked `needed:Followup`: parameter missingLower of Release (Releases → Release/Enter): no path checks it where it is used
- unchecked `needed:Followup`: parameter home of Release (Releases → Release/Gate): no path checks it where it is used
- unchecked `needed:Lane`: var sendBacks (NextIssue, Assess → Assess): no path checks it where it is used
- unchecked `needed:Lane`: var askRounds (BranchName, OthersBusy → OthersBusy): no path checks it where it is used
- unchecked `needed:Lane`: var pullRequest (Work → Gate, GateChildFailed): no path checks it where it is used
- unchecked `needed:Lane`: var head (Work → Gate): no path checks it where it is used
- unchecked `needed:Lane`: var risk (Work → Gate): no path checks it where it is used
- unchecked `needed:Lane`: file others.md (SeeOthers → OthersBusy): no path checks it where it is used
- unchecked `needed:Lane`: parameter head of PullRequest (Gate → PullRequest/Enter): no path checks it where it is used
- unchecked `needed:Lane`: parameter landing of PullRequest (Gate → PullRequest/Enter, PullRequest/Landing): no path checks it where it is used
- unchecked `needed:PullRequest`: var verdict (Judge → AfterFix): no path checks it where it is used
- unchecked `needed:PullRequest`: var findings (Judge → AfterCritical): no path checks it where it is used
- unchecked `needed:PullRequest`: var status (Landing, LaneMerge, SessionMerge, PostWaiting, PostWaitingStopped → Result, Close): no path checks it where it is used
- unchecked `needed:Release`: var newPackages (VersionPull → BrandNew): no path checks it where it is used
- unchecked `needed:Release`: parameter head of PullRequest (Gate → PullRequest/Enter): no path checks it where it is used
- unchecked `needed:Release`: parameter landing of PullRequest (Gate → PullRequest/Enter, PullRequest/Landing): no path checks it where it is used

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `post-note-note-posted` | `resolved` | `PostNote` sends `notePosted` back to `AnyWaiting` once |
| `brief-stopped` | `workStopped` | `BriefStopped` sends `briefStopped` back to `Stopped` once |
| `checkpoint-stopped` | `resolved` | `CheckpointStopped` sends `checkpointStopped` back to `DraftNote` once |
| `draft-note-stopped` | `resolved` | `DraftNoteStopped` sends `draftNoteStopped` back to `AnyWaiting` once |
| `post-note-stopped` | `resolved` | `PostNoteStopped` sends `postNoteStopped` back to `AnyWaiting` once |
| `checkpoint-revised` | `resolved` | the check sends a malformed answer back once: `Checkpoint`, `DraftNote` |
| `post-note-revised` | `resolved` | the check sends a malformed answer back once: `PostNote` |
| `collect-failed` | `workStopped` | `Collect` sends `failed` |
| `prepare-check-failed` | `workStopped` | `Prepare` sends `checkFailed` |
| `prepare-failed` | `workStopped` | `Prepare` sends `failed` |
| `brief-failed` | `workStopped` | `Brief` sends `failed` |
| `releases-release-left` | `waitingOnHuman` | `Releases` sends `releaseLeft` |
| `checkpoint-failed` | `resolved` | `Checkpoint` sends `failed` |
| `draft-note-failed` | `resolved` | `DraftNote` sends `failed` |
| `post-note-failed` | `resolved` | `PostNote` sends `failed` |
| `lane-work-claimed-elsewhere-twice` | `resolved` | one Lane: `Work` sends `claimedElsewhere` back to `NextIssue` twice, on the route of `resolved` |
| `lane-work-stuck` | `resolved` | one Lane: `Work` sends `stuck`, on the route of `resolved` |
| `lane-work-revise` | `resolved` | one Lane: the check sends `Work`'s malformed answer back once, on the route of `resolved` |
| `lane-assess-revise` | `resolved` | one Lane: the check sends `Assess`'s malformed answer back once, on the route of `resolved` |
| `pull-request-compare-same-change-twice` | `resolved` | one PullRequest: loop `refreshes` taken twice, on the route of `resolved` |
| `pull-request-after-critical-pass-left-twice` | `resolved` | one PullRequest: `AfterCritical` sends `passLeft` back to `Fix` twice, on the route of `resolved` |
| `pull-request-after-fix-plain-fixed-twice` | `resolved` | one PullRequest: `AfterFix` sends `plainFixed` back to `Landing` twice, on the route of `resolved` |
| `pull-request-difference-pass-difference-to-review-twice` | `resolved` | one PullRequest: `DifferencePass` sends `differenceToReview` back to `Review` twice, on the route of `resolved` |
| `pull-request-review-revise` | `resolved` | one PullRequest: the check sends `Review`'s malformed answer back once, on the route of `resolved` |
| `pull-request-judge-revise` | `resolved` | one PullRequest: the check sends `Judge`'s malformed answer back once, on the route of `resolved` |
| `pull-request-fix-revise` | `resolved` | one PullRequest: the check sends `Fix`'s malformed answer back once, on the route of `resolved` |
| `pull-request-lane-merge-revise` | `resolved` | one PullRequest: the check sends `LaneMerge`'s malformed answer back once, on the route of `resolved` |
| `pull-request-refresh-revise` | `resolved` | one PullRequest: the check sends `Refresh`'s malformed answer back once, on the route of `resolved` |
| `pull-request-compare-revise` | `resolved` | one PullRequest: the check sends `Compare`'s malformed answer back once, on the route of `resolved` |
| `release-publish-still-failing-elsewhere` | `waitingOnHuman` | one Release: loop `reruns` spent, `Publish` sends `stillFailing`, on the route of `releases-release-left` |
| `release-version-pull-new-package-found-elsewhere` | `waitingOnHuman` | one Release: `VersionPull` sends `newPackageFound`, on the route of `releases-release-left` |
| `release-brand-new-first-publish-elsewhere` | `waitingOnHuman` | one Release: `BrandNew` sends `firstPublish`, on the route of `releases-release-left` |
| `release-publish-served` | `resolved` | one Release: `Publish` sends `served`, on the route of `resolved` |
| `release-publish-no-trusted-publisher-elsewhere` | `waitingOnHuman` | one Release: `Publish` sends `noTrustedPublisher`, on the route of `releases-release-left` |
| `release-publish-not-served-elsewhere` | `waitingOnHuman` | one Release: `Publish` sends `notServed`, on the route of `releases-release-left` |
| `release-version-pull-stopped-version-pull-stopped-elsewhere` | `waitingOnHuman` | one Release: `VersionPullStopped` sends `versionPullStopped`, on the route of `releases-release-left` |
| `release-publish-stopped-publish-stopped-elsewhere` | `waitingOnHuman` | one Release: `PublishStopped` sends `publishStopped`, on the route of `releases-release-left` |
| `release-tell-human-stopped-tell-human-stopped-elsewhere` | `waitingOnHuman` | one Release: `TellHumanStopped` sends `tellHumanStopped`, on the route of `releases-release-left` |
| `release-version-pull-revise` | `resolved` | one Release: the check sends `VersionPull`'s malformed answer back once, on the route of `resolved` |
| `release-publish-revise` | `resolved` | one Release: the check sends `Publish`'s malformed answer back once, on the route of `resolved` |
| `release-tell-human-revise-elsewhere` | `waitingOnHuman` | one Release: the check sends `TellHuman`'s malformed answer back once, on the route of `releases-release-left` |
| `pull-request-compare-keeps-moving-elsewhere` | `waitingOnHuman` | one PullRequest: loop `refreshes` spent, `Compare` sends `keepsMoving`, on the route of `releases-release-left` |
| `pull-request-after-critical-passes-spent-elsewhere` | `waitingOnHuman` | one PullRequest: `AfterCritical` sends `passesSpent`, on the route of `releases-release-left` |
| `pull-request-fix-cannot-fix-elsewhere` | `waitingOnHuman` | one PullRequest: `Fix` sends `cannotFix`, on the route of `releases-release-left` |
| `pull-request-session-merge-not-mergeable-elsewhere` | `waitingOnHuman` | one PullRequest: `SessionMerge` sends `notMergeable`, on the route of `releases-release-left` |
| `pull-request-refresh-cannot-refresh-elsewhere` | `waitingOnHuman` | one PullRequest: `Refresh` sends `cannotRefresh`, on the route of `releases-release-left` |
| `pull-request-difference-pass-no-pass-left-elsewhere` | `waitingOnHuman` | one PullRequest: `DifferencePass` sends `noPassLeft`, on the route of `releases-release-left` |
| `pull-request-review-stopped-review-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `ReviewStopped` sends `reviewStopped`, on the route of `releases-release-left` |
| `pull-request-judge-stopped-judge-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `JudgeStopped` sends `judgeStopped`, on the route of `releases-release-left` |
| `pull-request-fix-stopped-fix-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `FixStopped` sends `fixStopped`, on the route of `releases-release-left` |
| `pull-request-session-merge-stopped-session-merge-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `SessionMergeStopped` sends `sessionMergeStopped`, on the route of `releases-release-left` |
| `pull-request-refresh-stopped-refresh-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `RefreshStopped` sends `refreshStopped`, on the route of `releases-release-left` |
| `pull-request-compare-stopped-compare-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `CompareStopped` sends `compareStopped`, on the route of `releases-release-left` |
| `pull-request-post-waiting-stopped-post-waiting-stopped-elsewhere` | `waitingOnHuman` | one PullRequest: `PostWaitingStopped` sends `postWaitingStopped`, on the route of `releases-release-left` |
| `pull-request-session-merge-revise` | `resolved` | one PullRequest: the check sends `SessionMerge`'s malformed answer back once, on the route of `resolved` |
| `pull-request-post-waiting-revise-elsewhere` | `waitingOnHuman` | one PullRequest: the check sends `PostWaiting`'s malformed answer back once, on the route of `releases-release-left` |
| `lane-assess-guidance-spent-waiting-on-human` | `waitingOnHuman` | one Lane: loop `sendBacks` spent, `Assess` sends `guidanceSpent`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-assess-given-up-twice-waiting-on-human` | `waitingOnHuman` | one Lane: `Assess` sends `givenUp` back to `Park` twice, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-work-stopped-work-stopped-twice-waiting-on-human` | `waitingOnHuman` | one Lane: `WorkStopped` sends `workStopped` back to `Park` twice, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-assess-stopped-assess-stopped-twice-waiting-on-human` | `waitingOnHuman` | one Lane: `AssessStopped` sends `assessStopped` back to `Park` twice, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-park-stopped-park-stopped-twice-waiting-on-human` | `waitingOnHuman` | one Lane: `ParkStopped` sends `parkStopped` back to `NextIssue` twice, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-branch-name-no-branch-waiting-on-human` | `waitingOnHuman` | one Lane: `BranchName` sends `noBranch`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-branch-name-no-answer-yet-late-waiting-on-human` | `waitingOnHuman` | one Lane: `BranchName`'s deadline passes, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `lane-park-revise-waiting-on-human` | `waitingOnHuman` | one Lane: the check sends `Park`'s malformed answer back once, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-compare-keeps-moving-waiting-on-human` | `waitingOnHuman` | one PullRequest: loop `refreshes` spent, `Compare` sends `keepsMoving`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-after-critical-passes-spent-waiting-on-human` | `waitingOnHuman` | one PullRequest: `AfterCritical` sends `passesSpent`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-fix-cannot-fix-waiting-on-human` | `waitingOnHuman` | one PullRequest: `Fix` sends `cannotFix`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-lane-merge-not-mergeable-waiting-on-human` | `waitingOnHuman` | one PullRequest: `LaneMerge` sends `notMergeable`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-refresh-cannot-refresh-waiting-on-human` | `waitingOnHuman` | one PullRequest: `Refresh` sends `cannotRefresh`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-difference-pass-no-pass-left-waiting-on-human` | `waitingOnHuman` | one PullRequest: `DifferencePass` sends `noPassLeft`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-review-stopped-review-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `ReviewStopped` sends `reviewStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-judge-stopped-judge-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `JudgeStopped` sends `judgeStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-fix-stopped-fix-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `FixStopped` sends `fixStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-lane-merge-stopped-lane-merge-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `LaneMergeStopped` sends `laneMergeStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-refresh-stopped-refresh-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `RefreshStopped` sends `refreshStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-compare-stopped-compare-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `CompareStopped` sends `compareStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-post-waiting-stopped-post-waiting-stopped-waiting-on-human` | `waitingOnHuman` | one PullRequest: `PostWaitingStopped` sends `postWaitingStopped`, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `pull-request-post-waiting-revise-waiting-on-human` | `waitingOnHuman` | one PullRequest: the check sends `PostWaiting`'s malformed answer back once, on the route of `resolved`; there `Outcome` sends `waitingOnHuman` |
| `collect-revised-publish-resolved` | `resolved` | the check sends a malformed answer back once: `Collect`, `Prepare`, `Brief`; a child sends `stillFailing` at `Publish`; there `Outcome` sends `resolved` |
| `collect-collected-in-layers-work-layers-left-held-freed` | `waitingOnHuman` | `Collect` sends `collectedInLayers`; a child sends `claimedElsewhere` at `Work`; there `LayersLeft` sends `layersLeft`; there `NextLayer` sends `heldFreed` |

Notes:
- no writer of laneOrder before it is read
- no writer of results before it is read
- no writer of releases before it is read
- no writer of waitingLeft before it is read
- path waiting-on-human dropped: not realizable by the generated data (Outcome sends resolved, not waitingOnHuman)
- path next-layer-held-freed dropped: not realizable by the generated data (NextLayer sends layerReady, not heldFreed)
- path next-layer-held-freed-once dropped: not realizable by the generated data (NextLayer sends layerReady, not heldFreed)
- path layers-left dropped: not realizable by the generated data (LayersLeft sends releasesDone, not layersLeft)
- path layers-left-once dropped: not realizable by the generated data (LayersLeft sends releasesDone, not layersLeft)
- path flag-ticket-labelled dropped: not realizable by the generated data (AnyWaiting sends noneWaiting, not someWaiting)
- path flag-wayfinder-commented dropped: not realizable by the generated data (AnyWaiting sends noneWaiting, not someWaiting)
- path flag-stopped dropped: not realizable by the generated data (AnyWaiting sends noneWaiting, not someWaiting)
- path collect-revised dropped: not realizable by the generated data (Outcome sends resolved, not waitingOnHuman)
- path flag-revised dropped: not realizable by the generated data (AnyWaiting sends noneWaiting, not someWaiting)
- path collect-collected-in-layers dropped: not realizable by the generated data (LayersLeft sends layersLeft, not releasesDone)
- path flag-failed dropped: not realizable by the generated data (AnyWaiting sends noneWaiting, not someWaiting)
- path next-layer-held-freed-layers-left-layers-left dropped: not realizable by the generated data (NextLayer sends layerReady, not heldFreed)
- path layers-left-layers-left-next-layer-held-freed dropped: not realizable by the generated data (LayersLeft sends releasesDone, not layersLeft)
- path next-layer-held-freed-resolved dropped: not realizable by the generated data (NextLayer sends layerReady, not heldFreed)
- path layers-left-layers-left-resolved dropped: not realizable by the generated data (LayersLeft sends releasesDone, not layersLeft)
- path lane-others-busy-asked-long-enough dropped: not realizable by the generated data (Lanes: Lane never sends OthersBusy:askedLongEnough)
- path lane-others-busy-others-working-twice dropped: not realizable by the generated data (Lanes: Lane never sends OthersBusy:othersWorking)
- path lane-others-busy-others-working-twice-left dropped: not realizable by the generated data (Lanes: Lane never sends OthersBusy:othersWorking)
- path lane-next-issue-needs-waiting-twice dropped: not realizable by the generated data (Lanes: Lane never sends NextIssue:needsWaiting)
- path lane-next-issue-needs-release-twice dropped: not realizable by the generated data (Lanes: Lane never sends NextIssue:needsRelease)
- path lane-branch-name-no-branch-twice dropped: not realizable by the generated data (Lanes: Lane never sends BranchName:noBranch)
- path lane-others-busy-others-finished-twice dropped: not realizable by the generated data (Lanes: Lane never sends OthersBusy:othersFinished)
- path lane-park-parked-twice dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-gate-child-failed-gate-child-failed-twice dropped: not realizable by the generated data (Lanes: Lane never sends GateChildFailed:gateChildFailed)
- path lane-enter-cannot-start dropped: not realizable by the generated data (Lanes: Lane never sends Enter:cannotStart)
- path lane-next-issue-needs-waiting dropped: not realizable by the generated data (Lanes: Lane never sends NextIssue:needsWaiting)
- path lane-next-issue-needs-release dropped: not realizable by the generated data (Lanes: Lane never sends NextIssue:needsRelease)
- path lane-next-issue-branch-blocked dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-branch-name-branch-named dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-others-busy-others-finished dropped: not realizable by the generated data (Lanes: Lane never sends OthersBusy:othersFinished)
- path lane-assess-given-up dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-park-parked dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-work-stopped-work-stopped dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-assess-stopped-assess-stopped dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path lane-gate-child-failed-gate-child-failed dropped: not realizable by the generated data (Lanes: Lane never sends GateChildFailed:gateChildFailed)
- path lane-park-stopped-park-stopped dropped: not realizable by the generated data (Outcome sends waitingOnHuman, not resolved)
- path pull-request-landing-by-session dropped: not realizable by the generated data (Lanes: Lane never sends Landing:bySession (ssueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate:leftOpen > NextIssue:branchBlocked > MarkAsking:markedAsking > BranchName:branchNamed > MarkWorking:markedWorking > NextIssue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate PullRequest never sends Landing:bySession))
- path pull-request-landing-held dropped: not realizable by the generated data (Lanes: Lane never sends Landing:held (sue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate:leftOpen > NextIssue:branchBlocked > MarkAsking:markedAsking > BranchName:branchNamed > MarkWorking:markedWorking > NextIssue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate PullRequest never sends Landing:held))
- path pull-request-session-merge-merge-done dropped: not realizable by the generated data (Lanes: Lane never sends SessionMerge:mergeDone (eady > Work:stuck > Assess:sentBack > Work:handedBack > Gate:leftOpen > NextIssue:branchBlocked > MarkAsking:markedAsking > BranchName:branchNamed > MarkWorking:markedWorking > NextIssue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate PullRequest never sends SessionMerge:mergeDone))
- path pull-request-session-merge-merge-refused dropped: not realizable by the generated data (Lanes: Lane never sends SessionMerge:mergeRefused (y > Work:stuck > Assess:sentBack > Work:handedBack > Gate:leftOpen > NextIssue:branchBlocked > MarkAsking:markedAsking > BranchName:branchNamed > MarkWorking:markedWorking > NextIssue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate PullRequest never sends SessionMerge:mergeRefused))
- path pull-request-close-cleared dropped: not realizable by the generated data (Lanes: Lane never sends Close:cleared (ue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate:leftOpen > NextIssue:branchBlocked > MarkAsking:markedAsking > BranchName:branchNamed > MarkWorking:markedWorking > NextIssue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate PullRequest never sends Close:cleared))
- path pull-request-session-merge-revise dropped: not realizable by the generated data (Lanes: Lane never sends SessionMerge:revise (ueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate:leftOpen > NextIssue:branchBlocked > MarkAsking:markedAsking > BranchName:branchNamed > MarkWorking:markedWorking > NextIssue:issueReady > Work:stuck > Assess:sentBack > Work:handedBack > Gate PullRequest never sends SessionMerge:revise))
- path release-enter-lower-missing dropped: not realizable by the generated data (Releases: Release never sends Enter:lowerMissing)
- path release-enter-lower-missing-elsewhere dropped: not realizable by the generated data (Releases: Release never sends Enter:lowerMissing)
- path release-gate-child-failed-gate-child-failed dropped: not realizable by the generated data (Releases: Release never sends GateChildFailed:gateChildFailed)
- path release-gate-child-failed-gate-child-failed-elsewhere dropped: not realizable by the generated data (Releases: Release never sends GateChildFailed:gateChildFailed)
- path pull-request-lane-merge-not-mergeable-elsewhere dropped: not realizable by the generated data (Releases: Release never sends LaneMerge:notMergeable (Enter:canRelease > VersionPull:versionPullFound > Gate PullRequest never sends LaneMerge:notMergeable))
- path pull-request-lane-merge-stopped-lane-merge-stopped-elsewhere dropped: not realizable by the generated data (Releases: Release never sends LaneMergeStopped:laneMergeStopped (Enter:canRelease > VersionPull:versionPullFound > Gate PullRequest never sends LaneMergeStopped:laneMergeStopped))
- path collect-collected-in-layers-layers-left dropped: not realizable by the generated data (NextLayer sends heldFreed, not layerReady)
- path next-layer-held-freed-later dropped: not realizable by the generated data (LayersLeft sends releasesDone, not layersLeft)
- path next-layer-held-freed-later-2 dropped: not realizable by the generated data (LayersLeft sends releasesDone, not layersLeft)
- path collect-collected-in-layers-layers-left-held-freed dropped: not realizable by the generated data (Outcome sends resolved, not waitingOnHuman)
- path collect-collected-in-layers-work dropped: not realizable by the generated data (LayersLeft sends layersLeft, not releasesDone)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | A lower-layer repository and a higher-layer one both have issues, and all lanes start at once. The higher lane's pull request passes its gate while the lower repository has not released yet. Does it merge now, or wait? | It merges now unless its issue needs the lower repository's change; then it waits until that change is released. Version pull requests merge in layer order where the repositories depend on each other. If the lower change ends Waiting on human, whatever needs it ends Waiting on human too, and the rest goes on. | fact | Lane/NextIssue (needsRelease, needsWaiting), Followup/NextLayer (heldFreed, layerReady), Release/Enter (lowerMissing). |
| `i2` | The second of five issues in a lane is left open as Waiting on human, so you ask the human for another branch name and no answer comes while the other lanes finish. What happens to the remaining three issues? | The other lanes carry on. If there is still no name when everything else is finished, the three issues end Waiting on human, with the branch name as the step needed, and the run goes to hand-off. | assume | Lane/BranchName, asked again each quarter of an hour while Lane/OthersBusy reads another lane at work; then Lane/Park (see departures). |
| `i3` | In one repository three issues merged and one is left open as Waiting on human. Is the repository still released in this run? | Yes. Once no more of its issues can move, what has merged is released through the version pull request, and the open issue stays on the Waiting on human list. If nothing merged, there is no release. The brand-new-package exception still applies. | fact | Release/Enter (nothingMerged, canRelease), started for every repository after its lane ended. |
| `i4` | A lane cannot bring an issue to a handback: the bug does not reproduce, the fix needs a product decision, or CI stays red for a real reason. How does that issue end? | The lane reports what it tried and you decide: send it back once with guidance, otherwise the issue ends Waiting on human with the exact question or step. If no pull request is open, the lane goes on to its next issue; if one is open, the blocked-branch rule applies. | assume | Lane/Work.stuck, Lane/Assess with the loop sendBacks (once), Lane/Park, Lane/NextIssue.branchBlocked. |
| `i5` | The verdict on a pull request is "merge after a fix" for a high, non-critical finding. The lane pushes the fix. Does anyone check it before the merge? | No new reviewer pass. The lane makes the fix, waits for green CI on the new head, posts the record and merges. | fact | PullRequest/Fix, PullRequest/AfterFix.plainFixed, PullRequest/LaneMerge. |
| `i6` | The verdict is merge, but the merge is refused because the head has moved or the branch now conflicts with `main`. What does the lane do? | The lane brings the branch up to date, waits for green CI and hands back the new head. You allow the merge if the reviewed change is the same. If resolving the conflict changed it, a fresh reviewer checks only that difference, counted as one of the three passes. | assume | PullRequest/Refresh, PullRequest/Compare, PullRequest/DifferencePass. |
| `i7` | The `publish` job fails for a reason other than a 404, or it is green but `npm view` still does not show the new version. What follows? | Re-run the failed job once, or keep checking npm for a bounded while if the job was green. If the version is still missing, the release ends Waiting on human with the error and the steps. The merged issues stay closed, and repositories that need that version are not released. | assume | Release/Publish with the loop reruns (once), Release/TellHuman, Release/Enter.lowerMissing. |
| `i8` | A version pull request holds one brand-new package and two existing packages with fixes ready. Does the whole release wait for the human's first publish? | Yes. The whole version pull request stays open and that repository's release ends Waiting on human; the run does not split the release. | fact | Release/Gate (landing hold), PullRequest/Landing.held, Release/BrandNew.firstPublish. |
| `i9` | At collection an issue turns out to be closed, claimed by another live session, or a duplicate. Does the run come back to it later, and does it count as unfinished? | No. It is set aside for the whole run and listed with its reason in the hand-off. It does not stop the run from ending and does not count as Waiting on human. | fact | Followup/Collect (setAside), Lane/Work.claimedElsewhere, Followup/Status (Set aside). |
| `i10` | During the run a lane or reviewer files a new issue in a repository whose lane is still working. Is it added to that lane? | No. The set is fixed at collection; new issues are filed and listed in the hand-off for a later run. | assume | Lane/Work (found), PullRequest/Judge (filedNow), Followup/Status (Issues filed along the way). |
| `i11` | The hand-off is reported and the Waiting on human list is not empty. Does the run stay open until the human has acted, for example done a first publish, and then finish the release? | No. The run ends at the hand-off with the list as its result, and a new session continues whatever the human unblocks. If the human answers before the hand-off, this run continues that item. | assume | Followup/Outcome.waitingOnHuman; an answer during the run is taken by Lane/BranchName (see departures). |
| `child-failure:Followup/Lanes.next.childFailed` | when one Lane child fails, what happens to the others and to Followup? Today the whole run fails | Let the other lanes run to completion; do not fail Followup. The failed lane's repository stops: issues already merged and closed stay so, and each unfinished one ends 'Waiting on human' with what failed, any open pull request and the exact next step. Followup then carries on with the gates and releases of the other repositories and reports the failure at hand off. Do not restart the branch over an open pull request. Work in higher layers that needs an unreleased change from the failed lane also waits on human. | assume | Followup/Lanes.childFailed, FindFailedLanes, SettleFailedLanes and TallyLanes; NextLayer and Lane/NextIssue park what needs an unreleased change; Status reports it. |
| `child-failure:Followup/Releases.next.childFailed` | when one Release child fails, what happens to the others and to Followup? Today the whole run fails | Let the other repositories' releases go on and do not fail Followup. Record the failed release as 'Waiting on human', saying how far it got (version pull request open or merged, publish job, npm view) and the exact next step, then include it in the hand off. Hold only the releases that depend on the failed one's new versions. Do not blindly redo a merge or publish that may already have happened; check first. | assume | Followup/Releases.childFailed, FindFailedReleases, SettleFailedReleases and TallyReleases; Release/Enter.lowerMissing holds the dependent releases; Status reports it. |
| `loop-exhausted:PullRequest.loops.refreshes.exhausted` | after 3 rounds of Compare:sameChange, the model sends keepsMoving to PostWaiting; the source does not say: is that right? | Yes. After 3 rounds, leave the pull request open and post 'Waiting on human' saying the branch or change kept moving, with the current head SHA and the steps to finish. The lane then stops for that repository, because 'A pull request left open blocks the branch'. The bound of 3 is practice, not text. | fact | PullRequest/Compare.keepsMoving (loop refreshes, bound 3) to PostWaiting, with the head and the steps; Lane/Gate.leftOpen then blocks the branch. |
| `loop-exhausted:Lane.loops.askRounds.exhausted` | after 96 rounds of OthersBusy:othersWorking, the model sends askedLongEnough to Park; the source does not say: is that right? | Yes, parking is the right destination, but only as a safety backstop against waiting for ever; 96 rounds is not a deadline the process sets. The normal trigger stays: no branch name when everything else is finished. If the cap is hit while other lanes are still working, park only the blocked lane's remaining issues as 'Waiting on human', ask for the branch name in that note, and let the other lanes carry on. | assume | Lane/OthersBusy: othersFinished is the normal trigger, askedLongEnough (loop askRounds) the backstop; both lead to Lane/Park with this lane's issues left and the branch name as the step. |

## Outside systems and their fakes

- github: GitHub: the issues, pull requests and CI runs of the repositories. Fake: a git repository in `fixtures/core`, `fixtures/app`, `fixtures/home`, made by `fixtures/setup.sh`; agents reach it through the start parameter `home`.
- npm: The npm registry. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).

## Departures (what the model cannot express)

- The question for another branch name stays open until every other lane is finished or asks one itself; it does not wait for the releases.: The releases start only when all lanes are back, so a lane that waited for them would never end. (source: "Ask the human for another branch name before starting the rest of that lane")
- Only a branch name is taken from the human during the run; a first publish or a trust setting done before the hand-off is not picked up.: The run has no moment at which it listens for an act on GitHub or npm; the hand-off lists the step and a new session continues it. (source: "Keep it to what the next session needs to continue")
- A lane of more than seven issues is not split into batches.: Each issue is worked by an agent call of its own, so no context holds them all, which is what the batches are for; the release follows the last issue. (source: "Split a lane of more than about seven issues into sequential batches")
- All releases of a layer start when all lanes are done, not when each lane is.: The lanes are joined as a group; the layers still release in order. (source: "A lane's last step hands back its repository's version pull request")
- That the other lanes and releases run to completion when one fails is left to the engine's join; the model only takes over from there, and a result that a lane or release handed back itself always wins over the one put together for it.: A model says where the failure of a child leads, not when the join reports it; a lane without a result by then is settled from what GitHub shows. (source: "Start one background lane per repository, all at once.")

## Assumptions and ambiguities

- Without a root ticket there is no checkpoint, note or label; the report to the human holds it all.: The source checkpoints a root ticket, and a list of references has none. (source: "or a list of `owner/repo#n` references")
- The gate's result, not the lane, starts the lane's next issue.: The lane is a process: its order is the chart's, not an agent's memory. (source: "starts its next issue")
- The gate runs on a version pull request with a brand-new package too, which then stays open.: The source gates every version pull request and only withholds the merge. (source: "Run the gate on it like any other pull request.")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `collectedInLayers`, `nothingToWork` |
| `Followup/Prepare` | session | normal | medium | `prepared` |
| `Followup/Brief` | session | normal | medium | `briefed` |
| `Followup/SettleFailedLanes` | session | normal | medium | `lanesSettled` |
| `Followup/SettleFailedReleases` | session | normal | medium | `releasesSettled` |
| `Followup/Checkpoint` | session | small | low | `checkpointed` |
| `Followup/DraftNote` | session | normal | medium | `noteNotNeeded`, `noteDrafted` |
| `Followup/PostNote` | session | small | low | `notePosted` |
| `Followup/Flag` | session | small | low | `ticketLabelled`, `wayfinderCommented` |
| `Lane/Work` | lane | big | high | `handedBack`, `stuck`, `claimedElsewhere` |
| `Lane/Assess` | session | big | high | `sentBack`, `givenUp` |
| `Lane/Park` | session | small | low | `parked` |
| `PullRequest/Review` | reviewer | big | high | `reviewed` |
| `PullRequest/Judge` | session | big | high | `mergeNow`, `fixNeeded`, `criticalFound`, `humanNeeded` |
| `PullRequest/Fix` | lane | big | high | `fixPushed`, `cannotFix` |
| `PullRequest/LaneMerge` | lane | normal | medium | `mergeDone`, `mergeRefused`, `notMergeable` |
| `PullRequest/SessionMerge` | session | normal | medium | `mergeDone`, `mergeRefused`, `notMergeable` |
| `PullRequest/Refresh` | lane | big | high | `refreshed`, `cannotRefresh` |
| `PullRequest/Compare` | session | normal | medium | `sameChange`, `otherChange` |
| `PullRequest/PostWaiting` | session | small | low | `waitingPosted` |
| `Release/VersionPull` | lane | normal | medium | `versionPullFound`, `newPackageFound`, `noVersionPull` |
| `Release/Publish` | session | normal | medium | `served`, `noTrustedPublisher`, `jobFailed`, `notServed` |
| `Release/TellHuman` | session | normal | medium | `told` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 7821 lines of JSON; 4 process(es), 85 leaves (23 agent), 97 states with composites;
- library: 158 generated files, 74232 lines; 83 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Shared as Run's shared data
  actor role_human as human
  participant PullRequest as PullRequest
  participant PullRequest_agent as PullRequest agent
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect (home, request)
  Followup_agent-->>Followup: Collect_rounds, aside, failedLanes, failedReleases, laneOrder, lanes, releases, rootTicket, setAside
  Followup->>Followup_agent: Prepare (home, lanes)
  Followup_agent-->>Followup: Prepare_rounds, repos
  Followup->>Followup_agent: Brief (lane-brief.md, home, lanes, repos)
  Followup_agent-->>Followup: lane-brief.md, Brief_rounds, jobs
  Note over Followup: Work
  loop each item of vars.jobs
    Followup->>+Lane: Lanes spawns Lane (repo, checkout, issues, startBranch, startBlocked, problem, pass, deferredBugs, laneBrief, home, others)
      Lane->>Lane_agent: Park (repo, toPark, waiting)
      Lane_agent-->>Lane: Park_rounds, posted, toPark, waiting
      Shared-->>Lane: Report reads pulls/*.json
      Lane->>Shared: Report writes lanes/*-*.json
      Lane->>Shared: MarkAsking writes asking/*-*.txt
      Note over Lane: Issue
      Lane->>Lane_agent: Work (branch, checkout, currentNote, currentRef, deferredBugs, filed, guidance, home, laneBrief, openPr, repo, setAside, stuckNote)
      Lane_agent-->>Lane: Work_rounds, ci, claimNote, filed, found, head, openPr, pullRequest, risk, setAside, stuckNote
      Lane->>Lane_agent: Assess (currentRef, openPr, repo, sendBacks, stuckNote)
      Lane_agent-->>Lane: Assess_rounds, blocked, guidance, humanStep, sendBacks, toPark
      Note over Lane: again: Work —failed→ WorkStopped
      Note over Lane: again: Assess —sentBack→ Work
      Note over Lane: again: Assess —failed→ AssessStopped
      Lane->>role_human: BranchName: asks branchName
      role_human-->>Lane: answers branchName
      loop each item of [vars.pullRequest]
        Lane->>+PullRequest: Gate spawns PullRequest (repo, pr, head, ref, risk, checkout, landing, home)
          Note over PullRequest: Gate
          PullRequest->>PullRequest_agent: Review (review.md, verdict.md, difference, headSha, home, passes, pr, ref, repo, reviewedHead, risk)
          PullRequest_agent-->>PullRequest: review.md, Review_rounds, passes, reviewedHead
          PullRequest->>PullRequest_agent: Judge (review.md, verdict.md, filed, fixed, home, landing, passes, pr, ref, repo)
          PullRequest_agent-->>PullRequest: verdict.md, Judge_rounds, filed, filedNow, findings, fixes, humanStep, verdict
          PullRequest->>PullRequest_agent: Fix (verdict.md, checkout, fixed, fixes, headSha, pr, repo)
          PullRequest_agent-->>PullRequest: Fix_rounds, ci, fixed, fixedNow, headSha, humanStep
          Note over PullRequest: again: Review —failed→ ReviewStopped
          Note over PullRequest: again: Judge —failed→ JudgeStopped
          Note over PullRequest: again: Fix —failed→ FixStopped
          Note over PullRequest: again: AfterCritical —passLeft→ Fix
          Note over PullRequest: again: AfterFix —criticalFixed→ Review
          Note over PullRequest: Merge
          PullRequest->>PullRequest_agent: LaneMerge (verdict.md, checkout, headSha, home, pr, ref, repo)
          PullRequest_agent-->>PullRequest: LaneMerge_rounds, humanStep, mergeCommit, mergeNote, mergedHead, recordUrl, status
          PullRequest->>PullRequest_agent: SessionMerge (verdict.md, checkout, headSha, home, pr, ref, repo)
          PullRequest_agent-->>PullRequest: SessionMerge_rounds, humanStep, mergeCommit, mergeNote, mergedHead, recordUrl, status
          PullRequest->>PullRequest_agent: Refresh (checkout, headSha, mergeNote, pr, repo)
          PullRequest_agent-->>PullRequest: Refresh_rounds, ci, difference, headSha, humanStep
          PullRequest->>PullRequest_agent: Compare (difference, fixes, headSha, mergeNote, pr, refreshes, reviewedHead)
          PullRequest_agent-->>PullRequest: Compare_rounds, difference, humanStep, refreshes
          Note over PullRequest: again: LaneMerge —failed→ LaneMergeStopped
          Note over PullRequest: again: SessionMerge —mergeRefused→ Refresh
          Note over PullRequest: again: SessionMerge —failed→ SessionMergeStopped
          Note over PullRequest: again: Refresh —failed→ RefreshStopped
          Note over PullRequest: again: Compare —sameChange→ Landing
          Note over PullRequest: again: Compare —failed→ CompareStopped
          PullRequest->>PullRequest_agent: PostWaiting (humanStep, pr, ref)
          PullRequest_agent-->>PullRequest: PostWaiting_rounds, postedUrl, status
          PullRequest->>Shared: Result writes pulls/*.json
          Note over PullRequest: again: Enter —versionPull→ Gate
          Note over PullRequest: again: Gate —passesSpent→ PostWaiting
          Note over PullRequest: again: Gate —cannotFix→ PostWaiting
          Note over PullRequest: again: Gate —plainFixed→ Merge
          Note over PullRequest: again: Gate —reviewStopped→ PostWaiting
          Note over PullRequest: again: Gate —judgeStopped→ PostWaiting
          Note over PullRequest: again: Gate —fixStopped→ PostWaiting
          Note over PullRequest: again: Merge —mergeDone→ Result
          Note over PullRequest: again: Merge —notMergeable→ PostWaiting
          Note over PullRequest: again: Merge —cannotRefresh→ PostWaiting
          Note over PullRequest: again: Merge —keepsMoving→ PostWaiting
          Note over PullRequest: again: Merge —noPassLeft→ PostWaiting
          Note over PullRequest: again: Merge —differenceToReview→ Gate
          Note over PullRequest: again: Merge —laneMergeStopped→ PostWaiting
          Note over PullRequest: again: Merge —sessionMergeStopped→ PostWaiting
          Note over PullRequest: again: Merge —refreshStopped→ PostWaiting
          Note over PullRequest: again: Merge —compareStopped→ PostWaiting
          Note over PullRequest: again: PostWaiting —waitingPosted→ Result
          Note over PullRequest: again: PostWaiting —failed→ PostWaitingStopped
          Note over PullRequest: again: PostWaitingStopped —postWaitingStopped→ Result
        PullRequest-->>-Lane: merged | cleared | waiting (Gate joins)
      end
      Lane->>Shared: MarkWorking writes asking/*-*.txt
      Shared-->>Lane: SeeOthers reads asking/*.txt
      Shared-->>Lane: SeeOthers reads lanes/*.json
      Note over Lane: again: Park —parked→ NextIssue
      Note over Lane: again: Park —failed→ ParkStopped
      Note over Lane: again: NextIssue —needsWaiting→ Park
      Note over Lane: again: ParkStopped —parkStopped→ NextIssue
      Note over Lane: again: Issue —claimedElsewhere→ NextIssue
      Note over Lane: again: Issue —guidanceSpent→ Park
      Note over Lane: again: Issue —givenUp→ Park
      Note over Lane: again: Issue —workStopped→ Park
      Note over Lane: again: Issue —assessStopped→ Park
      Note over Lane: again: BranchName —noBranch→ Park
      Note over Lane: again: Gate —issueMerged→ NextIssue
      Note over Lane: again: Gate —leftOpen→ NextIssue
      Note over Lane: again: MarkWorking —markedWorking→ NextIssue
      Note over Lane: again: GateChildFailed —gateChildFailed→ Park
      Note over Lane: again: OthersBusy —othersFinished→ Park
      Note over Lane: again: OthersBusy —askedLongEnough→ Park
      Note over Lane: again: OthersBusy —othersWorking→ BranchName
    Lane-->>-Followup: laneFinished (Lanes joins)
  end
  Shared-->>Followup: FindFailedLanes reads lanes/*-*.json
  Followup->>Followup_agent: SettleFailedLanes (failed-lanes.json, failedLanes, jobs, laneFailure)
  Followup_agent-->>Followup: SettleFailedLanes_rounds, failedLanes, laneFindings
  Note over Followup: again: SettleFailedLanes —lanesSettled→ TallyLanes
  Note over Followup: again: SettleFailedLanes —failed→ SettleFailedLanesStopped
  Note over Followup: again: SettleFailedLanesStopped —settleFailedLanesStopped→ TallyLanes
  Note over Followup: Release
  loop each item of vars.laneOrder.filter(l, l.layer == vars.layer)
    Followup->>+Release: Releases spawns Release (repo, checkout, mechanics, anyMerged, missingLower, home)
      Shared-->>Release: Report reads pulls/*.json
      Release->>Shared: Report writes releases/*.json
      Release->>Release_agent: TellHuman (cause, mechanics, repo, versionPull)
      Release_agent-->>Release: TellHuman_rounds, humanSteps, postedUrl, status
      Note over Release: Ship
      Release->>Release_agent: VersionPull (checkout, mechanics, repo)
      Release_agent-->>Release: VersionPull_rounds, newPackages, status, versionPull
      loop each item of [vars.versionPull]
        Release->>+PullRequest: Gate spawns PullRequest (repo, pr, head, ref, risk, checkout, landing, home)
          Note over PullRequest: Gate
          PullRequest->>PullRequest_agent: Review (review.md, verdict.md, difference, headSha, home, passes, pr, ref, repo, reviewedHead, risk)
          PullRequest_agent-->>PullRequest: review.md, Review_rounds, passes, reviewedHead
          PullRequest->>PullRequest_agent: Judge (review.md, verdict.md, filed, fixed, home, landing, passes, pr, ref, repo)
          PullRequest_agent-->>PullRequest: verdict.md, Judge_rounds, filed, filedNow, findings, fixes, humanStep, verdict
          PullRequest->>PullRequest_agent: Fix (verdict.md, checkout, fixed, fixes, headSha, pr, repo)
          PullRequest_agent-->>PullRequest: Fix_rounds, ci, fixed, fixedNow, headSha, humanStep
          Note over PullRequest: again: Review —failed→ ReviewStopped
          Note over PullRequest: again: Judge —failed→ JudgeStopped
          Note over PullRequest: again: Fix —failed→ FixStopped
          Note over PullRequest: again: AfterCritical —passLeft→ Fix
          Note over PullRequest: again: AfterFix —criticalFixed→ Review
          Note over PullRequest: Merge
          PullRequest->>PullRequest_agent: LaneMerge (verdict.md, checkout, headSha, home, pr, ref, repo)
          PullRequest_agent-->>PullRequest: LaneMerge_rounds, humanStep, mergeCommit, mergeNote, mergedHead, recordUrl, status
          PullRequest->>PullRequest_agent: SessionMerge (verdict.md, checkout, headSha, home, pr, ref, repo)
          PullRequest_agent-->>PullRequest: SessionMerge_rounds, humanStep, mergeCommit, mergeNote, mergedHead, recordUrl, status
          PullRequest->>PullRequest_agent: Refresh (checkout, headSha, mergeNote, pr, repo)
          PullRequest_agent-->>PullRequest: Refresh_rounds, ci, difference, headSha, humanStep
          PullRequest->>PullRequest_agent: Compare (difference, fixes, headSha, mergeNote, pr, refreshes, reviewedHead)
          PullRequest_agent-->>PullRequest: Compare_rounds, difference, humanStep, refreshes
          Note over PullRequest: again: LaneMerge —failed→ LaneMergeStopped
          Note over PullRequest: again: SessionMerge —mergeRefused→ Refresh
          Note over PullRequest: again: SessionMerge —failed→ SessionMergeStopped
          Note over PullRequest: again: Refresh —failed→ RefreshStopped
          Note over PullRequest: again: Compare —sameChange→ Landing
          Note over PullRequest: again: Compare —failed→ CompareStopped
          PullRequest->>PullRequest_agent: PostWaiting (humanStep, pr, ref)
          PullRequest_agent-->>PullRequest: PostWaiting_rounds, postedUrl, status
          PullRequest->>Shared: Result writes pulls/*.json
          Note over PullRequest: again: Enter —versionPull→ Gate
          Note over PullRequest: again: Gate —passesSpent→ PostWaiting
          Note over PullRequest: again: Gate —cannotFix→ PostWaiting
          Note over PullRequest: again: Gate —plainFixed→ Merge
          Note over PullRequest: again: Gate —reviewStopped→ PostWaiting
          Note over PullRequest: again: Gate —judgeStopped→ PostWaiting
          Note over PullRequest: again: Gate —fixStopped→ PostWaiting
          Note over PullRequest: again: Merge —mergeDone→ Result
          Note over PullRequest: again: Merge —notMergeable→ PostWaiting
          Note over PullRequest: again: Merge —cannotRefresh→ PostWaiting
          Note over PullRequest: again: Merge —keepsMoving→ PostWaiting
          Note over PullRequest: again: Merge —noPassLeft→ PostWaiting
          Note over PullRequest: again: Merge —differenceToReview→ Gate
          Note over PullRequest: again: Merge —laneMergeStopped→ PostWaiting
          Note over PullRequest: again: Merge —sessionMergeStopped→ PostWaiting
          Note over PullRequest: again: Merge —refreshStopped→ PostWaiting
          Note over PullRequest: again: Merge —compareStopped→ PostWaiting
          Note over PullRequest: again: PostWaiting —waitingPosted→ Result
          Note over PullRequest: again: PostWaiting —failed→ PostWaitingStopped
          Note over PullRequest: again: PostWaitingStopped —postWaitingStopped→ Result
        PullRequest-->>-Release: merged | cleared | waiting (Gate joins)
      end
      Release->>Release_agent: Publish (publishError, repo, reruns, versionPull)
      Release_agent-->>Release: Publish_rounds, cause, publishError, reruns, served, status, trustCommands
      Note over Release: again: VersionPull —newPackageFound→ Gate
      Note over Release: again: VersionPull —failed→ VersionPullStopped
      Note over Release: again: Publish —failed→ PublishStopped
      Note over Release: again: TellHuman —told→ Report
      Note over Release: again: TellHuman —failed→ TellHumanStopped
      Note over Release: again: Ship —noVersionPull→ Report
      Note over Release: again: Ship —leftOpen→ Report
      Note over Release: again: Ship —firstPublish→ TellHuman
      Note over Release: again: Ship —served→ Report
      Note over Release: again: Ship —noTrustedPublisher→ TellHuman
      Note over Release: again: Ship —stillFailing→ TellHuman
      Note over Release: again: Ship —notServed→ TellHuman
      Note over Release: again: Ship —versionPullStopped→ TellHuman
      Note over Release: again: Ship —gateChildFailed→ TellHuman
      Note over Release: again: Ship —publishStopped→ TellHuman
      Note over Release: again: TellHumanStopped —tellHumanStopped→ Report
    Release-->>-Followup: released | nothingToRelease | releaseWaiting (Releases joins)
  end
  Shared-->>Followup: FindFailedReleases reads releases/*.json
  Followup->>Followup_agent: SettleFailedReleases (failed-releases.json, failedReleases, releaseFailure, repos)
  Followup_agent-->>Followup: SettleFailedReleases_rounds, failedReleases, releaseFindings
  Note over Followup: again: Releases —releaseLeft→ TallyReleases
  Note over Followup: again: LayersLeft —layersLeft→ NextLayer
  Note over Followup: again: SettleFailedReleases —releasesSettled→ TallyReleases
  Note over Followup: again: SettleFailedReleases —failed→ SettleFailedReleasesStopped
  Note over Followup: again: SettleFailedReleasesStopped —settleFailedReleasesStopped→ TallyReleases
  Note over Followup: HandOff
  Note over Followup: Ticket
  Followup->>Followup_agent: Checkpoint (status.md, handoffGap, home, rootTicket)
  Followup_agent-->>Followup: Checkpoint_rounds, progressUrl
  Followup->>Followup_agent: DraftNote (handoff.md, status.md, handoffGap, home, rootTicket, sentDraftNote)
  Followup_agent-->>Followup: handoff.md, DraftNote_rounds, notePath, noteReason, sentDraftNote
  Followup->>Followup_agent: PostNote (handoff.md, handoffGap, home, notePath, rootTicket)
  Followup_agent-->>Followup: PostNote_rounds, noteUrl
  Followup->>Followup_agent: Flag (status.md, handoffGap, rootTicket)
  Followup_agent-->>Followup: Flag_rounds, flag
  Note over Followup: again: Checkpoint —failed→ CheckpointStopped
  Note over Followup: again: DraftNote —failed→ DraftNoteStopped
  Note over Followup: again: CheckpointStopped —checkpointStopped→ DraftNote
  Note over Followup: again: PostNote —notePosted→ AnyWaiting
  Note over Followup: again: PostNote —failed→ PostNoteStopped
  Note over Followup: again: DraftNoteStopped —draftNoteStopped→ AnyWaiting
  Note over Followup: again: Flag —failed→ FlagStopped
  Note over Followup: again: PostNoteStopped —postNoteStopped→ AnyWaiting
  Note over Followup: again: Ticket —noneWaiting→ Report
  Note over Followup: again: Ticket —ticketLabelled→ Report
  Note over Followup: again: Ticket —wayfinderCommented→ Report
  Note over Followup: again: Ticket —flagStopped→ Report
  Note over Followup: again: Collect —collectedInLayers→ Prepare
  Note over Followup: again: Collect —failed→ CollectStopped
  Note over Followup: again: Prepare —failed→ PrepareStopped
  Note over Followup: again: Brief —failed→ BriefStopped
  Note over Followup: again: PrepareStopped —prepareStopped→ Stopped
  Note over Followup: again: BriefStopped —briefStopped→ Stopped
  Note over Followup: again: Release —heldFreed→ Work
```

