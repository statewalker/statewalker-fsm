```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant PrepareRepository as PrepareRepository
  participant PrepareRepository_agent as PrepareRepository agent
  participant Shared as Run's shared data
  participant RepositoryLane as RepositoryLane
  participant RepositoryLane_agent as RepositoryLane agent
  actor role_human as human
  Note over FollowUp: CollectIssues
  FollowUp->>FollowUp_agent: CheckIssues (issueRefs, rootTicket)
  FollowUp_agent-->>FollowUp: CheckIssues_rounds, checkBlockedBy, checkedIssues, eligibleIssues, setAside
  FollowUp->>FollowUp_agent: ClaimIssues (eligibleIssues, setAside)
  FollowUp_agent-->>FollowUp: ClaimIssues_rounds, claimBlockedBy, claimedIssues, eligibleIssues, refusedClaims, setAside
  FollowUp->>FollowUp_agent: OrderLanes (eligibleIssues)
  FollowUp_agent-->>FollowUp: OrderLanes_rounds, lanes, orderBlockedBy
  Note over FollowUp: PrepareRepositories
  loop each item of vars.lanes
    FollowUp->>+PrepareRepository: PrepareEach spawns PrepareRepository (repository, inCloud)
      PrepareRepository->>PrepareRepository_agent: CheckOut (inCloud, repository)
      PrepareRepository_agent-->>PrepareRepository: CheckOut_rounds, checkout, humanStep, problem
      PrepareRepository->>PrepareRepository_agent: Survey (checkout, repository)
      PrepareRepository_agent-->>PrepareRepository: Survey_rounds, deferredBugs, releaseMechanics
      PrepareRepository->>Shared: PublishBlocked writes unprepared/*.json
      PrepareRepository->>Shared: Publish writes repositories/*.json
    PrepareRepository-->>-FollowUp: checkFailed | failed | prepared | blocked (PrepareEach joins)
  end
  Shared-->>FollowUp: GatherRepositories reads repositories/*.json
  Shared-->>FollowUp: GatherRepositories reads unprepared/*.json
  FollowUp->>FollowUp_agent: HoldIssues (lanes, unprepared)
  FollowUp_agent-->>FollowUp: HoldIssues_rounds, held
  Note over FollowUp: RunLanes
  FollowUp->>FollowUp_agent: PlanPass (laneResults, lanes, repositories, sessionBranch, waitLimit)
  FollowUp_agent-->>FollowUp: PlanPass_rounds, confirmed, laneBrief
  loop each item of vars.runLanes
    FollowUp->>+RepositoryLane: RunRepositoryLanes spawns RepositoryLane (lane, repository, checkout, releaseMechanics, issues, brief, sessionBranch, prior, waitLimit)
      RepositoryLane->>RepositoryLane_agent: WorkIssue (branch, brief, checkout, current, filed, repository, results, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: WorkIssue_rounds, ci, filed, headSha, humanSteps, issuesFiled, needsRelease, pullRequest, results
      RepositoryLane->>role_human: AskBranch: asks askBranch
      role_human-->>RepositoryLane: answers askBranch
      RepositoryLane->>RepositoryLane_agent: HandBackVersion (brief, checkout, releaseMechanics, repository, results, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: HandBackVersion_rounds, ci, headSha, humanSteps, packages, pullRequest
      RepositoryLane->>RepositoryLane_agent: Review (checkout, current, headSha, kind, passes, pullRequest, repository, reviewLog, reviewedSha)
      RepositoryLane_agent-->>RepositoryLane: Review_rounds, passes, review, reviewedSha
      RepositoryLane->>RepositoryLane_agent: HoldPullRequest (brief, current, headSha, humanSteps, kind, packages, pullRequest, repository, results, verdict)
      RepositoryLane_agent-->>RepositoryLane: HoldPullRequest_rounds, humanSteps, openPullRequest, results, versionGate
      RepositoryLane->>RepositoryLane_agent: StopLane (branch, brief, headSha, issues, kind, openPullRequest, packages, pullRequest, repository, results, versionGate)
      RepositoryLane_agent-->>RepositoryLane: StopLane_rounds, humanSteps, leftOpen, openPullRequest, results, stopped, versionGate
      RepositoryLane->>Shared: Report writes lane-results/*.json
      RepositoryLane->>Shared: Report writes lane-versions/*.json
      RepositoryLane->>RepositoryLane_agent: Judge (checkout, current, filed, fixed, headSha, kind, passes, pullRequest, repository, review, reviewLog)
      RepositoryLane_agent-->>RepositoryLane: Judge_rounds, filed, findingsFixed, fixed, humanSteps, issuesFiled, reviewLog, verdict
      RepositoryLane->>RepositoryLane_agent: FinishPullRequest (brief, checkout, current, filed, fixed, kind, packages, pullRequest, repository, results, reviewedSha, verdict, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: FinishPullRequest_rounds, ci, filed, headSha, humanSteps, issuesFiled, mergeCommit, openPullRequest, results, versionGate
      RepositoryLane->>RepositoryLane_agent: FixFindings (brief, checkout, filed, pullRequest, repository, reviewedSha, verdict, waitLimit)
      RepositoryLane_agent-->>RepositoryLane: FixFindings_rounds, ci, filed, headSha, humanSteps, issuesFiled
      Note over RepositoryLane: again: WorkIssue —deferred→ NextIssue
      Note over RepositoryLane: again: WorkIssue —timedOut→ StopLane
      Note over RepositoryLane: again: WorkIssue —checkFailed→ StopLane
      Note over RepositoryLane: again: AskBranch —branchGiven→ NextIssue
      Note over RepositoryLane: again: AskBranch —branchRefused→ StopLane
      Note over RepositoryLane: again: HandBackVersion —versionHandedBack→ Review
      Note over RepositoryLane: again: HandBackVersion —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: HandBackVersion —failed→ StopLane
      Note over RepositoryLane: again: HandBackVersion —timedOut→ StopLane
      Note over RepositoryLane: again: HandBackVersion —checkFailed→ StopLane
      Note over RepositoryLane: again: Review —failed→ StopLane
      Note over RepositoryLane: again: Review —timedOut→ StopLane
      Note over RepositoryLane: again: Review —checkFailed→ StopLane
      Note over RepositoryLane: again: HoldPullRequest —issueHeld→ NextIssue
      Note over RepositoryLane: again: HoldPullRequest —versionHeld→ Report
      Note over RepositoryLane: again: HoldPullRequest —failed→ StopLane
      Note over RepositoryLane: again: HoldPullRequest —timedOut→ StopLane
      Note over RepositoryLane: again: HoldPullRequest —checkFailed→ StopLane
      Note over RepositoryLane: again: StopLane —restStopped→ NextIssue
      Note over RepositoryLane: again: StopLane —versionStopped→ Report
      Note over RepositoryLane: again: Judge —passesSpent→ HoldPullRequest
      Note over RepositoryLane: again: Judge —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: Judge —failed→ StopLane
      Note over RepositoryLane: again: Judge —timedOut→ StopLane
      Note over RepositoryLane: again: Judge —checkFailed→ StopLane
      Note over RepositoryLane: again: FinishPullRequest —merged→ NextIssue
      Note over RepositoryLane: again: FinishPullRequest —versionCleared→ Report
      Note over RepositoryLane: again: FinishPullRequest —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: FinishPullRequest —failed→ StopLane
      Note over RepositoryLane: again: FinishPullRequest —timedOut→ StopLane
      Note over RepositoryLane: again: FinishPullRequest —checkFailed→ StopLane
      Note over RepositoryLane: again: FixFindings —fixPushed→ Review
      Note over RepositoryLane: again: FixFindings —heldForHuman→ HoldPullRequest
      Note over RepositoryLane: again: FixFindings —failed→ StopLane
      Note over RepositoryLane: again: FixFindings —timedOut→ StopLane
      Note over RepositoryLane: again: FixFindings —checkFailed→ StopLane
    RepositoryLane-->>-FollowUp: failed | reported (RunRepositoryLanes joins)
  end
  Shared-->>FollowUp: CollectLaneResults reads lane-results/*.json
  Shared-->>FollowUp: CollectLaneResults reads lane-versions/*.json
  Note over FollowUp: HandOff
  FollowUp->>FollowUp_agent: Checkpoint (progress, rootTicket)
  FollowUp_agent-->>FollowUp: Checkpoint_rounds, checkpointLink
  FollowUp->>FollowUp_agent: WriteNote (handoff-note.md, progress)
  FollowUp_agent-->>FollowUp: handoff-note.md, WriteNote_rounds, noteLink, noteUrl
  FollowUp->>FollowUp_agent: MarkTicket (noteLink, progress, rootTicket)
  FollowUp_agent-->>FollowUp: MarkTicket_rounds, noteComment, waitingMark
  Note over FollowUp: again: WriteNote —noNote→ RouteTicket
  Note over FollowUp: again: MarkTicket —ticketMarked→ ReportHandOff
  Note over FollowUp: ReleaseRepositories
  FollowUp->>FollowUp_agent: LeaveWaiting (current, holdKind, holdWhy, position, releaseFiled, releaseResults, repositories)
  FollowUp_agent-->>FollowUp: LeaveWaiting_rounds, comment, commentUrl, nextStep, position, releaseResults
  FollowUp->>FollowUp_agent: CheckRelease (current, releaseResults, repositories)
  FollowUp_agent-->>FollowUp: CheckRelease_rounds, blockedBy, checkEvidence, holdKind, holdWhy, newPackages
  FollowUp->>FollowUp_agent: MarkDeferred (laneResults, releaseResults)
  FollowUp_agent-->>FollowUp: MarkDeferred_rounds, markedResults, releaseResults
  FollowUp->>FollowUp_agent: MergeVersion (current)
  FollowUp_agent-->>FollowUp: MergeVersion_rounds, commit, holdKind, holdWhy, mergeAnswer, mergeCommit
  FollowUp->>FollowUp_agent: ConfirmRelease (confirmedNow, current, mergeCommit, position, releaseResults, repositories, waitLimit)
  FollowUp_agent-->>FollowUp: ConfirmRelease_rounds, confirmedNow, filed, holdKind, holdWhy, position, releaseEvidence, releaseFiled, releaseResults, served, untrusted
  Note over FollowUp: again: LeaveWaiting —commented→ Pick
  Note over FollowUp: again: CheckRelease —firstPublishNeeded→ LeaveWaiting
  Note over FollowUp: again: CheckRelease —heldBehind→ LeaveWaiting
  Note over FollowUp: again: MergeVersion —mergeRefused→ LeaveWaiting
  Note over FollowUp: again: ConfirmRelease —confirmed→ Pick
  Note over FollowUp: again: ConfirmRelease —publisherMissing→ LeaveWaiting
  Note over FollowUp: again: ConfirmRelease —unconfirmed→ LeaveWaiting
  Note over FollowUp: again: PrepareRepositories —partlyPrepared→ RunLanes
  Note over FollowUp: again: ReleaseRepositories —dependentsUnblocked→ RunLanes
  Note over FollowUp: again: ReleaseRepositories —releasesSettled→ HandOff
```
