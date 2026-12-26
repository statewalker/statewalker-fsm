```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  actor role_human as human
  Followup->>Followup_agent: Collect (request)
  Followup_agent-->>Followup: Collect_rounds, found, issues, laneResults, releaseResults, repositories, rootTicket, setAside, ticketKind
  Followup->>Followup_agent: Prepare (issues, sessionBranch, workspace)
  Followup_agent-->>Followup: Prepare_rounds, lanes, repositories
  Note over Followup: HandOff
  Shared-->>Followup: Tally reads gates/*.json
  Shared-->>Followup: Tally reads gates/release-*.json
  Followup->>Followup_agent: FileIssues (problems.json)
  Followup_agent-->>Followup: FileIssues_rounds, filed, filedIssues, gaps
  Shared-->>Followup: Summarize reads gates/*.json
  Shared-->>Followup: Summarize reads gates/release-*.json
  Followup->>Followup_agent: Checkpoint (progress.md, rootTicket)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: WriteNote (handoff.md, progress.md, rootTicket, sessionBranch, waiting)
  Followup_agent-->>Followup: WriteNote_rounds, noteComment, noteLink, notePath, whyNoNote
  Followup->>Followup_agent: FlagTicket (rootTicket, ticketKind, waiting)
  Followup_agent-->>Followup: FlagTicket_rounds, flag
  Note over Followup: again: FileIssues —problemsFiled→ Summarize
  Note over Followup: again: FileIssues —checkFailed→ Summarize
  Note over Followup: again: FileIssues —failed→ Summarize
  Note over Followup: again: Checkpoint —checkpointed→ WriteNote
  Note over Followup: again: Checkpoint —checkFailed→ WriteNote
  Note over Followup: again: Checkpoint —failed→ WriteNote
  Note over Followup: again: WriteNote —noteNotNeeded→ CloseOut
  Note over Followup: again: WriteNote —checkFailed→ CloseOut
  Note over Followup: again: WriteNote —failed→ CloseOut
  Note over Followup: again: FlagTicket —flagged→ Report
  Note over Followup: again: FlagTicket —checkFailed→ Report
  Note over Followup: again: FlagTicket —failed→ Report
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (repository, checkout, issues, sessionBranch, laneBrief, reviewerBrief, mechanics, homeRepository, maxPasses)
      Lane->>Lane_agent: FixIssue (branch, issue, problems, results)
      Lane_agent-->>Lane: FixIssue_rounds, branchFree, changeRisk, ciGreen, foundProblems, handedSha, headSha, humanSteps, issueRef, pr, problems, pullRequest, risk, steps, testsFirst
      Lane->>Lane_agent: FindVersionPr (results)
      Lane_agent-->>Lane: FindVersionPr_rounds, packages, version, versionPr, versionSha
      loop each item of [vars.issue]
        Lane->>+Gate: RunGate spawns Gate (key, repository, checkout, subject, pullRequest, headSha, risk, reviewerBrief, homeRepository, maxPasses)
          Gate->>Gate_agent: Review (currentSha, pass, problems, records, reviewedSha, reviewerBrief)
          Gate_agent-->>Gate: Review_rounds, commitReviewed, evidence, findings, outOfScope, problems, reviewedSha
          Gate->>Gate_agent: Judge (currentSha, evidence, findings, maxPasses, pass, records, reproductionAsked)
          Gate_agent-->>Gate: Judge_rounds, gateLine, humanSteps, needsReverify, records, reproductionAsked, request, status, steps, verdicts
          Gate->>Shared: PublishGate writes gates/*.json
          Gate->>Gate_agent: FixFindings (checkout, currentSha, findings, gateLine, needsReverify, pass, verdicts)
          Gate_agent-->>Gate: FixFindings_rounds, ciGreen, currentSha, fixedIds, newSha, pass, reproductionAsked, status
          Note over Gate: again: Review —failed→ PublishGate
          Note over Gate: again: Judge —reproduce→ Review
          Note over Gate: again: Judge —passesSpent→ PublishGate
          Note over Gate: again: Judge —fixesNeeded→ FixFindings
          Note over Gate: again: Judge —noFixNeeded→ PublishGate
          Note over Gate: again: Judge —needsHuman→ PublishGate
          Note over Gate: again: Judge —checkFailed→ PublishGate
          Note over Gate: again: Judge —failed→ PublishGate
          Note over Gate: again: FixFindings —criticalFixed→ Review
          Note over Gate: again: FixFindings —fixed→ PublishGate
          Note over Gate: again: FixFindings —checkFailed→ PublishGate
          Note over Gate: again: FixFindings —failed→ PublishGate
        Gate-->>-Lane: cleared | waiting | notCleared (RunGate joins)
      end
      Lane->>Lane_agent: MarkWaiting (gateStatus, issue, pullRequest, steps)
      Lane_agent-->>Lane: MarkWaiting_rounds, markedRef, steps, waitingComment
      Lane->>Shared: PublishLane writes lanes/*.json
      Shared-->>Lane: Verdict reads gates/*.json
      Lane->>Lane_agent: MergePr (gate.json, issue, pullRequest, results)
      Lane_agent-->>Lane: MergePr_rounds, issueClosed, mergeCommit, mergedHead, mergedRef, recordPosted, results
      Lane->>role_human: AskBranch: asks branch
      role_human-->>Lane: answers branch
      Note over Lane: again: FixIssue —checkFailed→ MarkWaiting
      Note over Lane: again: FixIssue —failed→ MarkWaiting
      Note over Lane: again: FindVersionPr —nothingToRelease→ PublishLane
      Note over Lane: again: FindVersionPr —checkFailed→ PublishLane
      Note over Lane: again: FindVersionPr —failed→ PublishLane
      Note over Lane: again: RunGate —childFailed→ Verdict
      Note over Lane: again: MarkWaiting —checkFailed→ RecordWaiting
      Note over Lane: again: MarkWaiting —failed→ RecordWaiting
      Note over Lane: again: Verdict —leftOpen→ MarkWaiting
      Note over Lane: again: RecordWaiting —branchUsable→ PickIssue
      Note over Lane: again: RecordWaiting —lastIssue→ FindVersionPr
      Note over Lane: again: MergePr —merged→ PickIssue
      Note over Lane: again: MergePr —checkFailed→ MarkWaiting
      Note over Lane: again: MergePr —failed→ MarkWaiting
      Note over Lane: again: AskBranch —branchNamed→ PickIssue
      Note over Lane: again: AskBranch —branchRefused→ FindVersionPr
    Lane-->>-Followup: handedOver (Lanes joins)
  end
  Shared-->>Followup: Gather reads lanes/*.json
  Note over Followup: Release
  loop each item of [vars.current]
    Followup->>+Gate: GateVersion spawns Gate (key, repository, checkout, subject, pullRequest, headSha, risk, reviewerBrief, homeRepository, maxPasses)
      Gate->>Gate_agent: Review (currentSha, pass, problems, records, reviewedSha, reviewerBrief)
      Gate_agent-->>Gate: Review_rounds, commitReviewed, evidence, findings, outOfScope, problems, reviewedSha
      Gate->>Gate_agent: Judge (currentSha, evidence, findings, maxPasses, pass, records, reproductionAsked)
      Gate_agent-->>Gate: Judge_rounds, gateLine, humanSteps, needsReverify, records, reproductionAsked, request, status, steps, verdicts
      Gate->>Shared: PublishGate writes gates/*.json
      Gate->>Gate_agent: FixFindings (checkout, currentSha, findings, gateLine, needsReverify, pass, verdicts)
      Gate_agent-->>Gate: FixFindings_rounds, ciGreen, currentSha, fixedIds, newSha, pass, reproductionAsked, status
      Note over Gate: again: Review —failed→ PublishGate
      Note over Gate: again: Judge —reproduce→ Review
      Note over Gate: again: Judge —passesSpent→ PublishGate
      Note over Gate: again: Judge —fixesNeeded→ FixFindings
      Note over Gate: again: Judge —noFixNeeded→ PublishGate
      Note over Gate: again: Judge —needsHuman→ PublishGate
      Note over Gate: again: Judge —checkFailed→ PublishGate
      Note over Gate: again: Judge —failed→ PublishGate
      Note over Gate: again: FixFindings —criticalFixed→ Review
      Note over Gate: again: FixFindings —fixed→ PublishGate
      Note over Gate: again: FixFindings —checkFailed→ PublishGate
      Note over Gate: again: FixFindings —failed→ PublishGate
    Gate-->>-Followup: cleared | waiting | notCleared (GateVersion joins)
  end
  Shared-->>Followup: VersionVerdict reads gates/release-*.json
  Followup->>Followup_agent: CommentWaiting (cause, current, publishNotes, releaseStatus)
  Followup_agent-->>Followup: CommentWaiting_rounds, commentedRepository, releaseComment, releaseSteps
  Followup->>Followup_agent: MergeVersion (version-gate.json, current)
  Followup_agent-->>Followup: MergeVersion_rounds, mergedAs, releaseStatus, versionCommit, versionHead, versionRecordPosted
  Followup->>Followup_agent: ConfirmVersions (current, mergedAs)
  Followup_agent-->>Followup: ConfirmVersions_rounds, cause, confirmedRepository, publishEvidence, publishNotes, releaseStatus, releaseSteps, served
  Note over Followup: again: GateVersion —childFailed→ VersionVerdict
  Note over Followup: again: VersionVerdict —versionLeftOpen→ CommentWaiting
  Note over Followup: again: CommentWaiting —checkFailed→ RecordRelease
  Note over Followup: again: CommentWaiting —failed→ RecordRelease
  Note over Followup: again: MergeVersion —checkFailed→ CommentWaiting
  Note over Followup: again: MergeVersion —failed→ CommentWaiting
  Note over Followup: again: RecordRelease —releaseRecorded→ PickRelease
  Note over Followup: again: ConfirmVersions —versionsServed→ RecordRelease
  Note over Followup: again: ConfirmVersions —trustMissing→ CommentWaiting
  Note over Followup: again: ConfirmVersions —notServed→ CommentWaiting
  Note over Followup: again: ConfirmVersions —checkFailed→ CommentWaiting
  Note over Followup: again: ConfirmVersions —failed→ CommentWaiting
  Note over Followup: again: Lanes —childFailed→ Gather
  Note over Followup: again: Release —allHandled→ HandOff
```
