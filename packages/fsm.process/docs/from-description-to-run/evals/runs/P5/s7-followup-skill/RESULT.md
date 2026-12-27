# RESULT

Verified: 4 process(es) compiled by the D compiler from `model.json` (5416 lines) into 98 files (19735 lines). 11 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Followup, Gate, Lane, Release
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Followup/process.fsm.json: ReleaseRepository.repositoryReleased "The repository is released or has nothing to release." joins two facts ("or"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Lane/process.fsm.json: HoldPlace.partlyMerged "The decision read merged work and unmerged issues." joins two facts ("and unmerged"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Followup 55 pairs, 24 covering routes; Gate 46 pairs, 22 covering routes; Lane 73 pairs, 31 covering routes; Release 61 pairs, 29 covering routes; 29 ms)
cases: ok (74 table leaves, 58141 cases, 37 from cases.json; 1 events produced only with route data; 10503 ms)
  warning   NO CASE Release/DraftFirstPublish: firstPublishDrafted: no case makes its rule hold (when outputs.event == "firstPublishDrafted" && "comment.md" in files && files["comment.md"] != "" && has(outputs.waitingSteps); it reads files["comment.md"], outputs.waitingSteps, vars.packages together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Release/CheckFirstPublish: the simulated data takes allKnown, not brandNew (the route's earlier inputs decide it))
  unreached Release/DraftFirstPublish: rule 1 (firstPublishDrafted) never holds in 576 cases
  paths-needed: 81 crossings, 14 covered, 67 no path checks; keep 2 of 13 paths: link-note-note-linked, real-resolved
  NEEDED      Followup: parameter key of Lane (RunLanes → Lane/Gate, Lane/TakeClearance, Lane/TakeGateWait, Lane/Publish): no path checks it where it is used
  NEEDED      Followup: parameter repository of Lane (RunLanes → Lane/NextIssue, Lane/Gate, Lane/Publish): no path checks it where it is used
  NEEDED      Followup: parameter issues of Lane (RunLanes → Lane/Begin): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Lane (RunLanes → Lane/Gate): no path checks it where it is used
  NEEDED      Followup: parameter branch of Lane (RunLanes → Lane/Gate, Lane/Publish, Lane/NoteStuck): no path checks it where it is used
  NEEDED      Followup: parameter laneBrief of Lane (RunLanes → Lane/Begin): no path checks it where it is used
  NEEDED      Followup: parameter skillDir of Lane (RunLanes → Lane/Gate): no path checks it where it is used
  NEEDED      Followup: parameter processRepo of Lane (RunLanes → Lane/Gate): no path checks it where it is used
  NEEDED      Followup: parameter key of Release (ReleaseRepository → Release/TakeHold, Release/RunGate, Release/TakeGate, Release/ReportReleased, Release/ReportNothing, Release/ReportHeld, Release/ReportGateWaits, Release/ReportWaiting): no path checks it where it is used
  NEEDED      Followup: parameter repository of Release (ReleaseRepository → Release/RunGate, Release/ReportReleased, Release/ReportNothing, Release/ReportHeld, Release/ReportGateWaits, Release/ReportWaiting): no path checks it where it is used
  NEEDED      Followup: parameter checkout of Release (ReleaseRepository → Release/RunGate): no path checks it where it is used
  NEEDED      Followup: parameter skillDir of Release (ReleaseRepository → Release/RunGate): no path checks it where it is used
  NEEDED      Followup: parameter processRepo of Release (ReleaseRepository → Release/RunGate): no path checks it where it is used
  NEEDED      Gate: var head (Review, Fix → Judge, Reproduce, Reverify, DraftWaiting, HandBack): no path checks it where it is used
  NEEDED      Gate: var reviewedHead (Review, Reverify → Reverify): no path checks it where it is used
  NEEDED      Gate: var toFile (Review, Judge, Fix → Judge, Fix, ProblemsLeft, FileIssues): no path checks it where it is used
  NEEDED      Gate: var fixedFindings (Review, Fix → Fix, HandBack): no path checks it where it is used
  NEEDED      Gate: var issuesFiled (Review, FileIssues → HandBack): no path checks it where it is used
  NEEDED      Gate: var waitingSteps (Review, DraftWaiting → PostWaiting, HandBack, Settle): no path checks it where it is used
  NEEDED      Gate: var findings (Review, Reproduce, Reverify → Judge, Reproduce, DraftWaiting): no path checks it where it is used
  NEEDED      Gate: var decision (Judge → AfterFix): no path checks it where it is used
  NEEDED      Gate: var evidenceAsked (Judge → Reproduce, DraftWaiting): no path checks it where it is used
  NEEDED      Gate: var stuckReason (Fix → DraftWaiting): no path checks it where it is used
  NEEDED      Gate: file verdict.md (Judge → Fix, DraftWaiting): no path checks it where it is used
  NEEDED      Gate: file record.md (Judge, Fix, DraftWaiting → Judge, Fix, Reverify, DraftWaiting, HandBack): no path checks it where it is used
  NEEDED      Lane: var remaining (Begin, CloseIssue, TakeGateWait, RecordWaiting, NoteUnclosed → NextIssue, CloseIssue, TakeGateWait, BranchFree, HoldPlace, AssessHold, Publish, HowEnded, RecordWaiting, NoteUnclosed): no path checks it where it is used
  NEEDED      Lane: var rows (Begin, CloseIssue, TakeGateWait, RecordWaiting, NoteUnclosed → CloseIssue, TakeGateWait, AssessHold, Publish, RecordWaiting, NoteUnclosed): no path checks it where it is used
  NEEDED      Lane: var waitingLines (Begin, TakeGateWait, RecordWaiting, NoteUnclosed → TakeGateWait, HoldPlace, AssessHold, Publish, RecordWaiting, NoteUnclosed, NoteUnassessed): no path checks it where it is used
  NEEDED      Lane: var gateFixes (Begin, TakeClearance, TakeGateWait → TakeClearance, TakeGateWait, Publish): no path checks it where it is used
  NEEDED      Lane: var filed (Begin, Fix, WatchCi, TakeClearance, TakeGateWait → Fix, WatchCi, TakeClearance, TakeGateWait, Publish): no path checks it where it is used
  NEEDED      Lane: var holdReason (Begin, AssessHold, NoteUnassessed → Publish): no path checks it where it is used
  NEEDED      Lane: var blocker (Begin, StartBranch, BranchFree → Publish): no path checks it where it is used
  NEEDED      Lane: var lastMerge (Begin, Merge → StartBranch, CloseIssue, HoldPlace): no path checks it where it is used
  NEEDED      Lane: var issue (NextIssue → WriteTest, Fix, Gate): no path checks it where it is used
  NEEDED      Lane: var ticket (NextIssue → Claim, WriteTest, Fix, Gate, TakeClearance, CloseIssue, TakeGateWait, CommentWaiting, NoteStuck, RecordWaiting, NoteUnclosed): no path checks it where it is used
  NEEDED      Lane: var pullRequest (NextIssue, OpenPullRequest → OpenPullRequest, WatchCi, Gate, TakeClearance, PostRecord, Merge, CloseIssue, TakeGateWait, BranchFree, NoteStuck, RecordWaiting, NoteUnclosed): no path checks it where it is used
  NEEDED      Lane: var issueNumber (NextIssue → Fix, CloseIssue, TakeGateWait, RecordWaiting, NoteUnclosed): no path checks it where it is used
  NEEDED      Lane: var issueTitle (NextIssue → CloseIssue, TakeGateWait, RecordWaiting, NoteUnclosed): no path checks it where it is used
  NEEDED      Lane: var waitingStep (Claim, WriteTest, Fix, WatchCi, Merge, NoteStuck → CommentWaiting, RecordWaiting): no path checks it where it is used
  NEEDED      Lane: var ciFailure (WriteTest, WatchCi → Fix): no path checks it where it is used
  NEEDED      Lane: var ciRounds (WriteTest, WatchCi → WatchCi): no path checks it where it is used
  NEEDED      Lane: var testEvidence (WriteTest → Fix): no path checks it where it is used
  NEEDED      Lane: var headSha (WatchCi → Gate): no path checks it where it is used
  NEEDED      Lane: var clearedHead (TakeClearance → Merge): no path checks it where it is used
  NEEDED      Lane: file lane-brief.md (Begin → StartBranch, Claim, WriteTest, Fix): no path checks it where it is used
  NEEDED      Lane: file pr.md (Fix → OpenPullRequest): no path checks it where it is used
  NEEDED      Lane: file record.md (TakeClearance → PostRecord): no path checks it where it is used
  NEEDED      Lane: parameter key of Gate (Gate → Gate/HandBack): no path checks it where it is used
  NEEDED      Lane: parameter headSha of Gate (Gate → Gate/Review): no path checks it where it is used
  NEEDED      Release: var filedIssues (TakeHold, AwaitChecks, AwaitPublish, FileDefect → AwaitChecks, AwaitPublish, FileDefect, DraftFailure, ReportReleased, ReportGateWaits, ReportWaiting): no path checks it where it is used
  NEEDED      Release: var mergeSha (TakeHold, MergeVersion → AwaitPublish, DraftFailure, ReportReleased, ReportWaiting): no path checks it where it is used
  NEEDED      Release: var hold (TakeHold → CheckHold): no path checks it where it is used
  NEEDED      Release: var pullRequest (FindVersionPullRequest → AwaitChecks, RunGate, TakeGate, MergeVersion, DraftFirstPublish, DraftTrust, DraftFailure, PostComment, ReportReleased, ReportGateWaits, ReportWaiting): no path checks it where it is used
  NEEDED      Release: var headBranch (FindVersionPullRequest → RunGate): no path checks it where it is used
  NEEDED      Release: var packages (FindVersionPullRequest → CheckFirstPublish, AwaitPublish, ConfirmVersions, DraftFirstPublish, DraftTrust, ReportGateWaits, ReportWaiting): no path checks it where it is used
  NEEDED      Release: var headSha (AwaitChecks → RunGate): no path checks it where it is used
  NEEDED      Release: var problem (AwaitChecks, MergeVersion, AwaitPublish, ConfirmVersions → FileDefect, DraftTrust, DraftFailure): no path checks it where it is used
  NEEDED      Release: var mergeHead (TakeGate → MergeVersion): no path checks it where it is used
  NEEDED      Release: var served (ConfirmVersions → ReportReleased): no path checks it where it is used
  NEEDED      Release: var waitingSteps (DraftFirstPublish, DraftTrust, DraftFailure → ReportWaiting): no path checks it where it is used
  NEEDED      Release: var commentUrl (PostComment → ReportWaiting): no path checks it where it is used
  NEEDED      Release: file hold.md (TakeHold → ReportHeld): no path checks it where it is used
  NEEDED      Release: file gate-record.md (TakeGate → MergeVersion): no path checks it where it is used
  NEEDED      Release: file gate-notes.md (TakeGate → ReportReleased): no path checks it where it is used
  NEEDED      Release: file comment.md (DraftFirstPublish, DraftTrust, DraftFailure → PostComment): no path checks it where it is used
  NEEDED      Release: parameter key of Gate (RunGate → Gate/HandBack): no path checks it where it is used
  NEEDED      Release: parameter headSha of Gate (RunGate → Gate/Review): no path checks it where it is used
  branches: 27 decision branches, 13 taken by a path
  BRANCH      Followup/NextRelease:repositoryLeft: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Followup/AnythingWaiting:ticketWaits: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:criticalFixed: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/AfterFix:readyToMerge: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/ProblemsLeft:problemsToFile: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/ProblemsLeft:noProblems: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/Settle:waitingOnHuman: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Gate/Settle:cleared: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/BranchFree:openPullRequestBlocks: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/BranchFree:laneGoesOn: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/HoldPlace:partlyMerged: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Lane/HowEnded:stopped: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/CheckHold:held: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Release/CheckFirstPublish:brandNew: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       check-failed (checkFailed)
PASS       failed (failed)
PASS       link-note-note-linked (resolved)
PASS       link-note-revised (resolved)
PASS       note-link-place-no-ticket-to-link-resolved (resolved)
PASS       nothing-to-resolve (nothingToResolve)
PASS       post-checkpoint-revised (resolved)
PASS       release-nothing-to-release (resolved)
PASS       release-repository-child-failed (childFailed)
PASS       resolved (resolved)
PASS       run-lanes-child-failed (childFailed)
  unproved  Followup: 28 of 55 pair(s) no path's trace takes, each on a covering route: Prepare:revise, Prepare:failed, WriteLaneBrief:revise, WriteLaneBrief:failed, Prepare:checkFailed, ReleaseRepository:releaseWaits, WriteLaneBrief:checkFailed, NextRelease:repositoryLeft, HandOff/DraftCheckpoint:revise, HandOff/DraftCheckpoint:failed, HandOff/PostCheckpoint:failed, HandOff/DraftNote:revise …
  unproved  Gate: 41 of 46 pair(s) no path's trace takes, each on a covering route: Review:revise, Review:failed, Judge:fixesAsked, Judge:criticalStillOpen, Judge:criticalFound, Judge:evidenceStillMissing, Judge:evidenceMissing, Judge:humanNeeded, Judge:revise, Judge:failed, ProblemsLeft:problemsToFile, Fix:fixesGreen …
  unproved  Lane: 55 of 73 pair(s) no path's trace takes, each on a covering route: StartBranch:branchBlocked, StartBranch:revise, HoldPlace:partlyMerged, Claim:claimHeld, Claim:revise, Claim:failed, AssessHold:releasable, AssessHold:holdNeeded, AssessHold:revise, AssessHold:failed, Resolve/WriteTest:testNeedsRelease, Resolve/WriteTest:testStuck …
  unproved  Release: 47 of 61 pair(s) no path's trace takes, each on a covering route: CheckHold:held, ReportHeld:waitingOnHuman, FindVersionPullRequest:revise, AwaitChecks:checksRed, AwaitChecks:revise, AwaitChecks:failed, RunGate:gateWaits, RunGate:childFailed, FileDefect:defectFiled, FileDefect:noDefect, FileDefect:revise, FileDefect:failed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Followup/Collect: noneLeft → the end nothingToResolve: sent as nothingToResolve
EVENT   Followup/ReportWaiting: reportedWaiting → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Followup/ReportResolved: reportedResolved → the end resolved: sent as resolved
EVENT   Lane/HowEnded: issuesNotStarted → the end stopped: sent as stopped
EVENT   Lane/HowEnded: allWorked → the end finished: sent as finished
EVENT   Gate/Settle: stepsWait → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Gate/Settle: nothingWaits → the end cleared: sent as cleared
EVENT   Release/ReportReleased: releaseReported → the end released: sent as released
EVENT   Release/ReportNothing: nothingReported → the end nothingToRelease: sent as nothingToRelease
EVENT   Release/ReportHeld: holdReported → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Release/ReportGateWaits: gateWaitReported → the end waitingOnHuman: sent as waitingOnHuman
EVENT   Release/ReportWaiting: waitReported → the end waitingOnHuman: sent as waitingOnHuman
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `nothing-to-resolve` | `nothingToResolve` | the shortest route to the end `nothingToResolve` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `link-note-note-linked` | `resolved` | `LinkNote` sends `noteLinked` back to `AnythingWaiting` once |
| `post-checkpoint-revised` | `resolved` | `PostCheckpoint`'s check sends a malformed answer back once |
| `link-note-revised` | `resolved` | `LinkNote`'s check sends a malformed answer back once |
| `run-lanes-child-failed` | `childFailed` | `RunLanes` sends `childFailed` (speculative) |
| `release-repository-release-waits` | `waitingOnHuman` | `ReleaseRepository` sends `releaseWaits` (speculative) |
| `release-repository-child-failed` | `childFailed` | `ReleaseRepository` sends `childFailed` (speculative) |
| `note-link-place-no-ticket-to-link-resolved` | `resolved` | `NoteLinkPlace` sends `noTicketToLink`, then the end `resolved` |
| `release-nothing-to-release` | `resolved` | in each Release, `FindVersionPullRequest` sends `noneOpen`, on the route of `resolved` (speculative) |

Speculative paths dropped after the run (a child's own route, a child stopping short or failing: the replay does not follow children, so such a path is kept only when it passes):

```
release-repository-release-waits: FAIL       release-repository-release-waits (expected waitingOnHuman, got resolved)
```

Notes:
- resolved: no route of Lane reaches finished, stopped through forms and first outcomes
- no writer of toRelease before it is read
- no writer of waitingText before it is read
- waiting-on-human: no route of Lane reaches finished, stopped through forms and first outcomes
- next-release-repository-left: no route of Lane reaches finished, stopped through forms and first outcomes
- note-link-place-no-ticket-to-link: no route of Lane reaches finished, stopped through forms and first outcomes
- link-note-note-linked: no route of Lane reaches finished, stopped through forms and first outcomes
- collect-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- prepare-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- write-lane-brief-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- draft-checkpoint-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- post-checkpoint-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- draft-note-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- commit-note-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- link-note-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- flag-ticket-revised: no route of Lane reaches finished, stopped through forms and first outcomes
- release-repository-release-waits: no route of Lane reaches finished, stopped through forms and first outcomes
- release-repository-release-waits: Release's agents play their default rows
- release-repository-child-failed: no route of Lane reaches finished, stopped through forms and first outcomes
- next-release-repository-left-resolved: no route of Lane reaches finished, stopped through forms and first outcomes
- note-link-place-ticket-to-link-waiting-on-human: no route of Lane reaches finished, stopped through forms and first outcomes
- note-link-place-no-ticket-to-link-resolved: no route of Lane reaches finished, stopped through forms and first outcomes
- lane-finished: no item's parameters take Lane that way
- lane-finished: no route of Lane reaches finished, stopped through forms and first outcomes
- lane-finished-2: no item's parameters take Lane that way
- lane-finished-2: no route of Lane reaches finished, stopped through forms and first outcomes
- lane-finished-3: no item's parameters take Lane that way
- lane-finished-3: no route of Lane reaches finished, stopped through forms and first outcomes
- release-nothing-to-release: no route of Lane reaches finished, stopped through forms and first outcomes
- path waiting-on-human dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path next-release-repository-left dropped: not realizable by the generated data (NextRelease sends noneToRelease, not repositoryLeft)
- path note-link-place-no-ticket-to-link dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path collect-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path prepare-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path write-lane-brief-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path draft-checkpoint-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path draft-note-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path commit-note-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not listWaits)
- path flag-ticket-revised dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not ticketWaits)
- path next-release-repository-left-resolved dropped: not realizable by the generated data (NextRelease sends noneToRelease, not repositoryLeft)
- path note-link-place-ticket-to-link-waiting-on-human dropped: not realizable by the generated data (AnythingWaiting sends nothingWaits, not ticketWaits)
- path link-note-note-linked-2 dropped: not realizable by the generated data (CheckpointPlace sends ticketToCheckpoint, not noTicketToCheckpoint)
- path link-note-revised-2 dropped: not realizable by the generated data (CheckpointPlace sends ticketToCheckpoint, not noTicketToCheckpoint)
- path flag-ticket-revised-2 dropped: not realizable by the generated data (CheckpointPlace sends ticketToCheckpoint, not noTicketToCheckpoint)
- path note-link-place-ticket-to-link-waiting-on-human-2 dropped: not realizable by the generated data (CheckpointPlace sends ticketToCheckpoint, not noTicketToCheckpoint)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `layer-order` | Lower layers should merge and release first, yet every lane starts at once. How is the layer order kept? | Lanes run all at once; the releases run after them, one repository at a time in layer order. Lanes may merge their issue pull requests in parallel, but a repository's version pull request is merged only once every lower layer in the run has been released (published and confirmed with npm view) or is known to have nothing to release. This is chosen because it keeps both "Start one background lane per repository, all at once" and "lower layers merge and release first" where it matters, at the release. If an issue truly needs a lower layer's unreleased change, that is a per-issue dependency and it waits for that release. | assume | RunLanes, NextRelease and ReleaseRepository; the held cell keeps back higher layers when a release waits; Lane contract for an issue needing an unreleased lower layer |
| `root-ticket` | When the human names only a list of issues, which ticket gets the checkpoint, the link and the label? | No ticket: only the report and the note. The text lets the human start from "a root ticket ... or a list of `owner/repo#n` references", so a root ticket cannot be required. With a bare list, skip the root checkpoint, link and label. Each waiting issue still carries its own `Waiting on human:` steps, the note is written only when the issues can't hold what is left, and the report to the human leads with what is blocked. Do not create or guess a root ticket. | fact | The rootTicket cell Collect sets (blank for a bare list); CheckpointPlace, NoteLinkPlace and AnythingWaiting skip the checkpoint, link and label |
| `three-passes` | Does "at most three passes" count the first review? | Yes: three reviews in all, the first review and at most two re-verifications. If a critical finding is still open after the third, the pull request is left Waiting on human. This is the plain reading of "a critical finding is still open after three passes" and the usual practice. If `docs/process/merging.md` counts differently, it governs, since it defines the gate. | assume | Gate contract: a bound of two re-verifications, then waitingOnHuman; departure on merging.md |
| `no-new-branch` | A pull request left open blocks the branch and the human gives no other branch name. What happens to the rest of the lane? | The lane stops, and the remaining issues are listed as waiting on human for a branch name. The text says "The lane then stops for that repository and hands back" and "never restart the branch over an open pull request". The other lanes and the hand-off carry on; the run does not wait for the name. | fact | Lane contract: end stopped, a waiting line asking for the branch name, no form; RunLanes joins on finished and stopped |
| `stopped-lane-release` | Is a repository released when its lane stopped before its last issue? | Yes: release what was merged, through the same gate and layer order. This is practice, not text: merged and closed work should ship, and the version pull request is separate from the blocked session branch. The orchestrator picks up the version pull request if the stopped lane did not hand it back. The exceptions are the ones the text already gives, such as a brand-new package awaiting its first publish, and the case where the merged work is unsafe or broken without an unmerged issue. | fact | RunLanes joins on stopped too, then every repository is released; the export lanes/<key>-hold.md holds back unsafe merged work in Release |
| `publish-fails` | What happens when the publish job fails for another reason than a 404 or a CI flake? | The release waits on human, with the failed job, its error and the exact next steps. This is chosen because the release path is high-risk and the text's end state for anything the session cannot finish is waiting on human. If the cause is a defect in the repository, file it as a new issue in that project's tracker. Releases of higher layers that depend on the unpublished versions are held too. | assume | Release contract: waitingOnHuman with the job, its error and next steps, a defect filed as an issue; ReleaseRepository moves higher layers to held |
| `issue-stuck` | What happens to an issue the lane cannot bring to a pull request with green CI? | It waits on human with the exact steps, and the lane goes on to its next issue. If a pull request is left open for it, the lane stops and hands back, and another branch name is asked for before the rest is started. The text says each issue ends "merged and closed, or waiting on human with the exact steps" and that "A pull request left open blocks the branch". | fact | Lane contract: the issue waits on human and the lane goes on, or stops when its pull request stays open |

## Outside systems and their fakes

- github: The issue trackers, pull requests and CI of the repositories, reached with gh. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- npm: The npm registry, reached with npm. Fake: `fixtures/bin/npm` (canned answers in `fixtures/.server/npm.json`, calls logged to `fixtures/.server/log.jsonl`).
- repositories: The checkouts of the issues' repositories, under the workspace folder. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `workspace`.
- process docs: The root project's process documents. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `processRepo`.
- skill folder: This skill's brief templates. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `skillDir`.

## Departures (what the model cannot express)

- Releases start once every lane has ended, not as each lane ends.: Parallel children cannot be ordered among themselves; this keeps the layer order of the releases. The merges of different lanes keep no order. (source: "so lower layers merge and release first")
- A lane of more than about seven issues is not split into batches.: Each issue is worked by its own agent calls, so no context holds them all, which is what the batches are for. (source: "Split a lane of more than about seven issues into sequential batches")
- Waits on CI and the publish job happen inside the agent step that needs them.: A pure wait has no one to answer it. (source: "Use a background bash until-loop on the check runs")
- The gate always stops after three reviews, even if docs/process/merging.md counts otherwise.: A loop bound is a fixed number; the owner lets the document govern, so the bound is changed in the model if it differs. (source: "at most three passes")
- An issue that needs a lower layer's unreleased change waits on human for that release and a later run.: Releases start after every lane has ended, so the lane cannot resume the issue in this run. (source: "so lower layers merge and release first")
- Another branch name is asked for in the waiting list and the report, not by a form during the lane.: The owner says the lane stops and the run does not wait for the name. (source: "Ask the human for another branch name before starting the rest of that lane")

## Assumptions and ambiguities

- A run whose issues are all set aside ends nothingToResolve, with the reasons in setAside.: The source gives no step for an empty set of lanes. (source: "is set aside with a stated reason")
- The release looks for the version pull request itself.: The lane's last step only hands it back, and the repository names it "version packages". (source: "A lane's last step hands back its repository's version pull request")
- A gate that ends waiting on human comments on its ticket, or on the pull request when it has none (a version pull request); the caller of a cleared gate posts the record and merges.: The lane merges its own pull requests but the session merges the version one, which resolves no issue. (source: "**You** merge it")
- [Lane] A red CI is repaired at most three times; then the issue waits on human.: The source gives no bound, and a loop with no person must end. (source: "once CI on that head is green")
- [Lane] A pull request whose CI stays red, or whose merge is refused, is left open, so the lane stops when issues are left. An issue stuck before its pull request lets the lane go on.: The source never closes an unmerged pull request, and an open one blocks the branch. (source: "A pull request left open blocks the branch.")
- [Lane] An issue found under someone else's live claim is not taken: it waits on human.: The claim was checked when the issues were collected, and may have come since. (source: "it has no live claim")
- [Lane] A pull request already open on the session branch before the lane's next issue stops the lane.: The branch is never restarted over an open pull request. (source: "never restart the branch over an open pull request")
- [Lane] The risk named to the gate is the issue's note, or its title when the note is empty.: The gate needs a risk for every pull request. (source: "Name the risk the change carries")
- [Lane] An agent whose answer keeps failing its check leaves the issue waiting on human; a hold that cannot be assessed holds the release.: The root waits only for finished and stopped, and unassessed merged work may be unsafe. (source: "**waiting on human**")
- [Lane] The lane assesses whether merged work can be released only when an issue is left unmerged.: The hold concerns merged work that needs an unmerged issue. (source: "(assumed) the hold export")
- [Gate] The reviewer is sent back for evidence at most three times in a gate, then the pull request waits on human; this does not count as a pass.: The source gives no bound, and a loop with no person must end; three is one per review. (source: "Ask the reviewer to reproduce the fix through the shipped dependencies.")
- [Gate] Fixes that cannot reach green CI leave the pull request waiting on human.: The source gives no other end for a pull request that cannot be merged. (source: "left open with `Waiting on human` on its issue")
- [Gate] Out-of-scope problems and CI flakes are gathered through the passes and filed once by the session, before the results are handed back.: The source does not say who files them; one step does one duplicate check for all. (source: "become new issues in the project's own tracker, after a duplicate check")
- [Gate] The lane fills the fixes into the record rows and the gate line for the new head.: The verdict gives it the exact rows and line, and the head is only known after its push. (source: "the exact record row and the `<!-- gate: ... -->` line")
- [Release] The gate runs on a version pull request that holds a brand-new package too, before it is left open; its record is then not posted.: The source runs the gate first and names the brand-new case after it, and it posts the record only on the way to a merge. (source: "Run the gate on it like any other pull request. Then:")
- [Release] A version pull request whose CI stays red, whose merge GitHub refuses, or whose versions npm does not serve after a green job waits on human, as a failed publish does.: The source gives no route; its end state for what the session cannot finish is waiting on human. (source: "A green job is not proof that npm serves the versions.")
- [Release] A flake that fails again after one re-run counts as a failure.: The source gives no bound on re-runs, and a loop with no person must end. (source: "Re-run only the failed jobs")
- [Release] The session lets the workflow runs on main end before it concludes that no version pull request is open.: The last merges may still be producing it. (source: "its repository's version pull request")
- [Release] A held release is reported in the waiting file and not commented on the version pull request.: The hold is read before any version pull request is looked for, and the lane already put the reason on its issues. (source: "**waiting on human** with the exact steps the human must take")

## Out of scope

- Pollers in the foreground hit the 10-minute limit.: A limit of the source's own runtime; the steps that wait say to wait in the background. (source: "Pollers in the foreground hit the 10-minute limit.")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Followup/Collect` | session | big | high | `collected`, `noneLeft` |
| `Followup/Prepare` | session | big | high | `prepared` |
| `Followup/WriteLaneBrief` | session | normal | medium | `briefed` |
| `Followup/DraftCheckpoint` | session | normal | medium | `checkpointDrafted` |
| `Followup/PostCheckpoint` | session | small | low | `checkpointed` |
| `Followup/DraftNote` | session | big | high | `noNoteNeeded`, `noteDrafted` |
| `Followup/CommitNote` | session | small | low | `noteCommitted` |
| `Followup/LinkNote` | session | small | low | `noteLinked` |
| `Followup/FlagTicket` | session | small | low | `flagged` |
| `Lane/StartBranch` | lane | small | low | `branchReady`, `branchBlocked` |
| `Lane/Claim` | lane | small | low | `claimed`, `claimHeld` |
| `Lane/WriteTest` | lane | big | high | `testFails`, `testNeedsRelease`, `testStuck` |
| `Lane/Fix` | lane | big | high | `fixed`, `fixNeedsRelease`, `fixStuck` |
| `Lane/OpenPullRequest` | lane | small | low | `opened` |
| `Lane/WatchCi` | lane | small | low | `ciGreen`, `ciRed` |
| `Lane/PostRecord` | lane | small | low | `recordPosted` |
| `Lane/Merge` | lane | small | low | `merged`, `mergeRefused` |
| `Lane/CloseIssue` | lane | small | low | `closed` |
| `Lane/CommentWaiting` | lane | small | low | `waitCommented` |
| `Lane/AssessHold` | lane | big | high | `releasable`, `holdNeeded` |
| `Gate/Review` | reviewer | big | high | `reviewed` |
| `Gate/Judge` | session | big | high | `mergeAsIs`, `fixesAsked`, `criticalFound`, `evidenceMissing`, `humanNeeded` |
| `Gate/Reproduce` | reviewer | big | high | `reproduced` |
| `Gate/Fix` | lane | big | high | `fixesGreen`, `fixesStuck` |
| `Gate/Reverify` | reviewer | big | high | `reverified` |
| `Gate/DraftWaiting` | session | big | high | `waitingDrafted` |
| `Gate/PostWaiting` | session | small | low | `waitingPosted` |
| `Gate/FileIssues` | session | normal | medium | `issuesFiled` |
| `Release/FindVersionPullRequest` | session | normal | medium | `found`, `noneOpen` |
| `Release/AwaitChecks` | session | normal | medium | `checksGreen`, `checksRed` |
| `Release/MergeVersion` | session | normal | medium | `merged`, `mergeRefused` |
| `Release/AwaitPublish` | session | normal | medium | `published`, `untrusted`, `publishFailed` |
| `Release/ConfirmVersions` | session | small | low | `confirmed`, `notServed` |
| `Release/FileDefect` | session | normal | medium | `defectFiled`, `noDefect` |
| `Release/DraftFirstPublish` | session | normal | medium | `firstPublishDrafted` |
| `Release/DraftTrust` | session | normal | medium | `trustDrafted` |
| `Release/DraftFailure` | session | normal | medium | `failureDrafted` |
| `Release/PostComment` | session | small | low | `commented` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 5416 lines of JSON; 4 process(es), 74 leaves (38 agent), 80 states with composites;
- library: 98 generated files, 19735 lines; 12 generated paths.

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
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect (processRepo, request)
  Followup_agent-->>Followup: Collect_rounds, asideLines, lanes, namedTicket, rootTicket, setAside
  Followup->>Followup_agent: Prepare (lanes, workspace)
  Followup_agent-->>Followup: Prepare_rounds, prepared
  Followup->>Followup_agent: WriteLaneBrief (lane-brief.md, branch, lanes, processRepo, skillDir)
  Followup_agent-->>Followup: lane-brief.md, WriteLaneBrief_rounds
  loop each item of vars.lanes
    Followup->>+Lane: RunLanes spawns Lane (key, repository, issues, checkout, deferredBugs, branch, laneBrief, skillDir, processRepo)
      Lane->>Lane_agent: StartBranch (lane-brief.md, branch, checkout, lastMerge, repository)
      Lane_agent-->>Lane: StartBranch_rounds, baseSha, blocker
      Lane->>Lane_agent: Claim (lane-brief.md, processRepo, ticket)
      Lane_agent-->>Lane: Claim_rounds, claimUrl, waitingStep
      Lane->>Lane_agent: AssessHold (checkout, remaining, repository, rows, waitingLines)
      Lane_agent-->>Lane: AssessHold_rounds, holdReason
      Lane->>Shared: Publish writes lanes/*.md
      Lane->>Shared: Publish writes lanes/*-waiting.md
      Lane->>Shared: Publish writes lanes/*-hold.md
      Note over Lane: Resolve
      Lane->>Lane_agent: WriteTest (lane-brief.md, branch, checkout, deferredBugs, issue, processRepo, ticket)
      Lane_agent-->>Lane: WriteTest_rounds, ciFailure, ciRounds, testEvidence, waitingStep
      Lane->>Lane_agent: Fix (lane-brief.md, pr.md, branch, checkout, ciFailure, deferredBugs, filed, issue, issueNumber, testEvidence, ticket)
      Lane_agent-->>Lane: pr.md, Fix_rounds, filed, filedNow, waitingStep
      Lane->>Lane_agent: OpenPullRequest (pr.md, branch, checkout, pullRequest, repository)
      Lane_agent-->>Lane: OpenPullRequest_rounds, pullRequest
      Lane->>Lane_agent: WatchCi (checkout, ciRounds, filed, pullRequest, repository)
      Lane_agent-->>Lane: WatchCi_rounds, ciFailure, ciRounds, filed, filedNow, headSha, waitingStep
      Note over Lane: again: WatchCi —ciRed→ Fix
      Lane->>Lane_agent: CommentWaiting (ticket, waitingStep)
      Lane_agent-->>Lane: CommentWaiting_rounds, waitingUrl
      loop each item of [vars.pullRequest]
        Lane->>+Gate: Gate spawns Gate (key, repository, checkout, pullRequest, headSha, headBranch, ticket, risk, skillDir, processRepo)
          Gate->>Gate_agent: Review (headSha, processRepo, pullRequest, repository, risk, skillDir, ticket)
          Gate_agent-->>Gate: Review_rounds, findings, fixedFindings, head, issuesFiled, reviewedHead, toFile, waitingSteps
          Gate->>Gate_agent: Judge (record.md, verdict.md, evidenceRounds, findings, head, processRepo, pullRequest, repository, reverifications, risk, ticket, toFile)
          Gate_agent-->>Gate: record.md, verdict.md, Judge_rounds, decision, evidenceAsked, evidenceRounds, problems, reverifications, toFile
          Gate->>Gate_agent: Fix (record.md, verdict.md, checkout, fixedFindings, headBranch, processRepo, pullRequest, repository, toFile)
          Gate_agent-->>Gate: record.md, Fix_rounds, ci, fixed, fixedFindings, head, problems, stuckReason, toFile
          Gate->>Gate_agent: DraftWaiting (record.md, evidenceAsked, findings, head, processRepo, pullRequest, repository, stuckReason, ticket)
          Gate_agent-->>Gate: record.md, DraftWaiting_rounds, waitingSteps
          Gate->>Gate_agent: Reproduce (evidenceAsked, findings, head, pullRequest, repository)
          Gate_agent-->>Gate: Reproduce_rounds, findings
          Gate->>Gate_agent: FileIssues (pullRequest, repository, toFile)
          Gate_agent-->>Gate: FileIssues_rounds, issuesFiled
          Gate->>Shared: HandBack writes gates/*/head.txt
          Gate->>Shared: HandBack writes gates/*/record.md
          Gate->>Shared: HandBack writes gates/*/notes.md
          Gate->>Shared: HandBack writes gates/*/waiting.md
          Gate->>Gate_agent: PostWaiting (pullRequest, repository, ticket, waitingSteps)
          Gate_agent-->>Gate: PostWaiting_rounds, commentUrl
          Gate->>Gate_agent: Reverify (record.md, head, processRepo, pullRequest, repository, reviewedHead, risk, skillDir)
          Gate_agent-->>Gate: Reverify_rounds, findings, reviewedHead
          Note over Gate: again: Judge —criticalFound→ Fix
          Note over Gate: again: Judge —evidenceStillMissing→ DraftWaiting
          Note over Gate: again: Judge —humanNeeded→ DraftWaiting
          Note over Gate: again: Fix —fixesStuck→ DraftWaiting
          Note over Gate: again: Reproduce —reproduced→ Judge
          Note over Gate: again: FileIssues —issuesFiled→ HandBack
          Note over Gate: again: AfterFix —readyToMerge→ ProblemsLeft
          Note over Gate: again: PostWaiting —waitingPosted→ ProblemsLeft
          Note over Gate: again: Reverify —reverified→ Judge
        Gate-->>-Lane: checkFailed | failed | waitingOnHuman | cleared (Gate joins)
      end
      Shared-->>Lane: TakeClearance reads gates/*-*/head.txt
      Shared-->>Lane: TakeClearance reads gates/*-*/notes.md
      Shared-->>Lane: TakeClearance reads gates/*-*/record.md
      Shared-->>Lane: TakeGateWait reads gates/*-*/notes.md
      Shared-->>Lane: TakeGateWait reads gates/*-*/waiting.md
      Lane->>Lane_agent: PostRecord (record.md, pullRequest, repository)
      Lane_agent-->>Lane: PostRecord_rounds, recordUrl
      Lane->>Lane_agent: Merge (clearedHead, pullRequest, repository)
      Lane_agent-->>Lane: Merge_rounds, lastMerge, waitingStep
      Lane->>Lane_agent: CloseIssue (issueNumber, issueTitle, lastMerge, pullRequest, remaining, rows, ticket)
      Lane_agent-->>Lane: CloseIssue_rounds, closedUrl, remaining, rows
      Note over Lane: again: StartBranch —branchBlocked→ HoldPlace
      Note over Lane: again: Claim —checkFailed→ NoteStuck
      Note over Lane: again: NoteStuck —stuckNoted→ CommentWaiting
      Note over Lane: again: AssessHold —releasable→ Publish
      Note over Lane: again: AssessHold —holdNeeded→ Publish
      Note over Lane: again: Resolve —testNeedsRelease→ CommentWaiting
      Note over Lane: again: Resolve —testStuck→ CommentWaiting
      Note over Lane: again: Resolve —checkFailed→ NoteStuck
      Note over Lane: again: Resolve —fixNeedsRelease→ CommentWaiting
      Note over Lane: again: Resolve —fixStuck→ CommentWaiting
      Note over Lane: again: Resolve —ciStuck→ CommentWaiting
      Note over Lane: again: CommentWaiting —checkFailed→ RecordWaiting
      Note over Lane: again: NoteUnassessed —unassessedNoted→ Publish
      Note over Lane: again: TakeGateWait —gateWaitTaken→ BranchFree
      Note over Lane: again: BranchFree —openPullRequestBlocks→ HoldPlace
      Note over Lane: again: BranchFree —laneGoesOn→ NextIssue
      Note over Lane: again: PostRecord —checkFailed→ NoteStuck
      Note over Lane: again: Merge —mergeRefused→ CommentWaiting
      Note over Lane: again: Merge —checkFailed→ NoteStuck
      Note over Lane: again: CloseIssue —closed→ NextIssue
      Note over Lane: again: NoteUnclosed —unclosedNoted→ NextIssue
    Lane-->>-Followup: failed | childFailed | stopped | finished (RunLanes joins)
  end
  loop each item of [vars.toRelease[0]]
    Followup->>+Release: ReleaseRepository spawns Release (key, repository, checkout, releaseMechanics, branch, skillDir, processRepo)
      Shared-->>Release: TakeHold reads lanes/*-hold.md
      Release->>Shared: ReportHeld writes releases/*.md
      Release->>Shared: ReportHeld writes releases/*-waiting.md
      Release->>Release_agent: FindVersionPullRequest (checkout, releaseMechanics, repository)
      Release_agent-->>Release: FindVersionPullRequest_rounds, headBranch, packages, pullRequest
      Release->>Release_agent: AwaitChecks (filedIssues, pullRequest, repository)
      Release_agent-->>Release: AwaitChecks_rounds, filedIssues, filedNow, headSha, problem
      Release->>Shared: ReportNothing writes releases/*.md
      Release->>Shared: ReportNothing writes releases/*-waiting.md
      loop each item of [vars.pullRequest]
        Release->>+Gate: RunGate spawns Gate (key, repository, checkout, pullRequest, headSha, headBranch, ticket, risk, skillDir, processRepo)
          Gate->>Gate_agent: Review (headSha, processRepo, pullRequest, repository, risk, skillDir, ticket)
          Gate_agent-->>Gate: Review_rounds, findings, fixedFindings, head, issuesFiled, reviewedHead, toFile, waitingSteps
          Gate->>Gate_agent: Judge (record.md, verdict.md, evidenceRounds, findings, head, processRepo, pullRequest, repository, reverifications, risk, ticket, toFile)
          Gate_agent-->>Gate: record.md, verdict.md, Judge_rounds, decision, evidenceAsked, evidenceRounds, problems, reverifications, toFile
          Gate->>Gate_agent: Fix (record.md, verdict.md, checkout, fixedFindings, headBranch, processRepo, pullRequest, repository, toFile)
          Gate_agent-->>Gate: record.md, Fix_rounds, ci, fixed, fixedFindings, head, problems, stuckReason, toFile
          Gate->>Gate_agent: DraftWaiting (record.md, evidenceAsked, findings, head, processRepo, pullRequest, repository, stuckReason, ticket)
          Gate_agent-->>Gate: record.md, DraftWaiting_rounds, waitingSteps
          Gate->>Gate_agent: Reproduce (evidenceAsked, findings, head, pullRequest, repository)
          Gate_agent-->>Gate: Reproduce_rounds, findings
          Gate->>Gate_agent: FileIssues (pullRequest, repository, toFile)
          Gate_agent-->>Gate: FileIssues_rounds, issuesFiled
          Gate->>Shared: HandBack writes gates/*/head.txt
          Gate->>Shared: HandBack writes gates/*/record.md
          Gate->>Shared: HandBack writes gates/*/notes.md
          Gate->>Shared: HandBack writes gates/*/waiting.md
          Gate->>Gate_agent: PostWaiting (pullRequest, repository, ticket, waitingSteps)
          Gate_agent-->>Gate: PostWaiting_rounds, commentUrl
          Gate->>Gate_agent: Reverify (record.md, head, processRepo, pullRequest, repository, reviewedHead, risk, skillDir)
          Gate_agent-->>Gate: Reverify_rounds, findings, reviewedHead
          Note over Gate: again: Judge —criticalFound→ Fix
          Note over Gate: again: Judge —evidenceStillMissing→ DraftWaiting
          Note over Gate: again: Judge —humanNeeded→ DraftWaiting
          Note over Gate: again: Fix —fixesStuck→ DraftWaiting
          Note over Gate: again: Reproduce —reproduced→ Judge
          Note over Gate: again: FileIssues —issuesFiled→ HandBack
          Note over Gate: again: AfterFix —readyToMerge→ ProblemsLeft
          Note over Gate: again: PostWaiting —waitingPosted→ ProblemsLeft
          Note over Gate: again: Reverify —reverified→ Judge
        Gate-->>-Release: checkFailed | failed | waitingOnHuman | cleared (RunGate joins)
      end
      Release->>Release_agent: FileDefect (checkout, filedIssues, problem, repository)
      Release_agent-->>Release: FileDefect_rounds, filedIssues, filedNow
      Shared-->>Release: TakeGate reads gates/*-*/head.txt
      Shared-->>Release: TakeGate reads gates/*-*/notes.md
      Shared-->>Release: TakeGate reads gates/*-*/record.md
      Shared-->>Release: ReportGateWaits reads gates/*-*/notes.md
      Shared-->>Release: ReportGateWaits reads gates/*-*/waiting.md
      Release->>Shared: ReportGateWaits writes releases/*.md
      Release->>Shared: ReportGateWaits writes releases/*-waiting.md
      Release->>Release_agent: DraftFailure (comment.md, filedIssues, mergeSha, problem, pullRequest, repository)
      Release_agent-->>Release: comment.md, DraftFailure_rounds, waitingSteps
      Release->>Release_agent: PostComment (comment.md, pullRequest, repository)
      Release_agent-->>Release: PostComment_rounds, commentUrl
      Release->>Release_agent: DraftFirstPublish (comment.md, checkout, packages, pullRequest, releaseMechanics, repository)
      Release_agent-->>Release: comment.md, DraftFirstPublish_rounds, waitingSteps
      Release->>Release_agent: MergeVersion (gate-record.md, mergeHead, pullRequest, repository)
      Release_agent-->>Release: MergeVersion_rounds, mergeSha, problem, recordUrl
      Release->>Shared: ReportWaiting writes releases/*.md
      Release->>Shared: ReportWaiting writes releases/*-waiting.md
      Release->>Release_agent: AwaitPublish (filedIssues, mergeSha, packages, releaseMechanics, repository)
      Release_agent-->>Release: AwaitPublish_rounds, filedIssues, filedNow, problem
      Release->>Release_agent: ConfirmVersions (packages)
      Release_agent-->>Release: ConfirmVersions_rounds, problem, served
      Release->>Release_agent: DraftTrust (comment.md, checkout, packages, problem, pullRequest, repository)
      Release_agent-->>Release: comment.md, DraftTrust_rounds, waitingSteps
      Release->>Shared: ReportReleased writes releases/*.md
      Release->>Shared: ReportReleased writes releases/*-waiting.md
      Note over Release: again: FileDefect —noDefect→ DraftFailure
      Note over Release: again: DraftFirstPublish —firstPublishDrafted→ PostComment
      Note over Release: again: MergeVersion —mergeRefused→ DraftFailure
      Note over Release: again: AwaitPublish —publishFailed→ FileDefect
      Note over Release: again: ConfirmVersions —notServed→ FileDefect
      Note over Release: again: DraftTrust —trustDrafted→ PostComment
    Release-->>-Followup: checkFailed | failed | childFailed | released | nothingToRelease | waitingOnHuman (ReleaseRepository joins)
  end
  Note over Followup: HandOff
  Shared-->>Followup: Gather reads lanes/*-waiting.md
  Shared-->>Followup: Gather reads lanes/*.md
  Shared-->>Followup: Gather reads releases/*-waiting.md
  Shared-->>Followup: Gather reads releases/*.md
  Followup->>Followup_agent: DraftCheckpoint (progress.md, results.md, waiting.md, processRepo)
  Followup_agent-->>Followup: progress.md, DraftCheckpoint_rounds
  Followup->>Followup_agent: PostCheckpoint (progress.md, rootTicket)
  Followup_agent-->>Followup: PostCheckpoint_rounds, checkpointUrl
  Followup->>Followup_agent: DraftNote (note.md, progress.md, results.md, waiting.md, processRepo)
  Followup_agent-->>Followup: note.md, DraftNote_rounds
  Followup->>Followup_agent: CommitNote (note.md, branch, processRepo)
  Followup_agent-->>Followup: CommitNote_rounds, noteUrl
  Followup->>Followup_agent: FlagTicket (waiting.md, rootTicket)
  Followup_agent-->>Followup: FlagTicket_rounds, ticketFlag
  Followup->>Followup_agent: LinkNote (noteUrl, rootTicket)
  Followup_agent-->>Followup: LinkNote_rounds, noteCommentUrl
  Note over Followup: again: PostCheckpoint —checkpointed→ DraftNote
  Note over Followup: again: FlagTicket —flagged→ ReportWaiting
  Note over Followup: again: NoteLinkPlace —noTicketToLink→ AnythingWaiting
  Note over Followup: again: LinkNote —noteLinked→ AnythingWaiting
  Note over Followup: again: ReleaseRepository —releaseWaits→ NextRelease
  Note over Followup: again: NextRelease —repositoryLeft→ ReleaseRepository
```

