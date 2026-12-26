%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Shared as Run's shared data
  participant Repository as Repository
  participant Repository_agent as Repository agent
  actor Person
  participant PullRequest as PullRequest
  participant PullRequest_agent as PullRequest agent
  Followup->>Followup_agent: CollectIssues (issues, projectRoot, rootTicket)
  Followup_agent-->>Followup: CollectIssues_rounds, candidates, lanes, repositories, rootTicketKind, setAside
  Followup->>Followup_agent: PrepareRepositories (inCloud, projectRoot, repositories)
  Followup_agent-->>Followup: PrepareRepositories_rounds, prepared
  Shared-->>Followup: GatherResults reads repositories/*.json
  Followup->>Followup_agent: StartLanes (lane-brief.md, batchSize, laneBriefTemplate, prepared, projectRoot, repositories)
  Followup_agent-->>Followup: lane-brief.md, StartLanes_rounds, issueNotes, lanes
  Followup->>Followup_agent: CheckpointRoot (issueTable, projectRoot, rootTicket, setAsideList, waitingList)
  Followup_agent-->>Followup: CheckpointRoot_rounds, checkpointUrl
  Followup->>Followup_agent: DecideNote (filedList, fixedList, issueTable, projectRoot, rootTicket, setAsideList, waitingList)
  Followup_agent-->>Followup: DecideNote_rounds, notePath, noteReason
  loop each item of vars.lanes
    Followup->>+Repository: RunRepositories spawns Repository (id, repository, layer, dependsOn, checkout, mechanics, issues, peers, sessionBranch, laneBrief, reviewerBrief, projectRoot)
      Repository->>Shared: PickNextIssue writes repositories/*.json
      Repository->>Repository_agent: ClaimIssue (issue, position, projectRoot, repository, results)
      Repository_agent-->>Repository: ClaimIssue_rounds, claim, position, results
      Repository->>Person: AskBranchName: asks branch
      Person-->>Repository: answers branch
      Repository->>Shared: AskBranchName writes repositories/*.json
      Repository->>Repository_agent: FixIssue (branch, checkout, dependsOn, filed, issue, laneBrief, lastMerged, lowerRelease, mechanics, projectRoot, pullRequest, repository)
      Repository_agent-->>Repository: FixIssue_rounds, change, filed, filedIssues, headSha, neededRepository, pullRequest
      Repository->>Repository_agent: MarkIssueWaiting (issue, neededRepository, projectRoot, pullRequest, repository)
      Repository_agent-->>Repository: MarkIssueWaiting_rounds, issueWaiting
      Repository->>Repository_agent: MarkRestWaiting (blockers, issues, projectRoot, repository, results)
      Repository_agent-->>Repository: MarkRestWaiting_rounds, restMarked
      Shared-->>Repository: WaitForReleaseTurn reads repositories/*.json
      Repository->>Shared: WaitForReleaseTurn writes repositories/*.json
      Repository->>Shared: CloseRepository writes repositories/*.json
      loop each item of [vars.issue]
        Repository->>+PullRequest: RunIssueGate spawns PullRequest (id, kind, repository, checkout, laneBrief, reviewerBrief, projectRoot, branch, pullRequest, headSha, issue, riskNote)
          PullRequest->>PullRequest_agent: WaitForCi (afterCi, attempts, head, pullRequest, repository)
          PullRequest_agent-->>PullRequest: WaitForCi_rounds, attempts, ci
          PullRequest->>PullRequest_agent: NameRisk (head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, repository, riskNote, verdict)
          PullRequest_agent-->>PullRequest: NameRisk_rounds, risk, riskAreas
          PullRequest->>PullRequest_agent: RepairCi (branch, checkout, ci, filed, head, issue, laneBrief, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RepairCi_rounds, filed, filedIssues, head, repairedHead, repairedJobs
          PullRequest->>PullRequest_agent: RerunFailedJobs (ci, filed, head, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RerunFailedJobs_rounds, filed, filedIssues, rerun
          PullRequest->>PullRequest_agent: MarkWaiting (attempts, ci, head, issue, kind, projectRoot, pullRequest, records, repository, verdict)
          PullRequest_agent-->>PullRequest: MarkWaiting_rounds, waiting
          PullRequest->>PullRequest_agent: ReviewPullRequest (filed, head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, records, repository, reproduceRequest, reviewerBrief, risk, riskAreas)
          PullRequest_agent-->>PullRequest: ReviewPullRequest_rounds, filed, filedIssues, findings, reproduction, reviewedHead, triedToBreak
          PullRequest->>PullRequest_agent: MergePullRequest (attempts, head, issue, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: MergePullRequest_rounds, afterCi, attempts, head, merge, mergeCommit, outcome, reproduceRequest, reproduced
          PullRequest->>PullRequest_agent: PostRecord (head, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: PostRecord_rounds, outcome, recordUrl
          PullRequest->>Shared: HandBack writes gates/*.json
          PullRequest->>PullRequest_agent: JudgeFindings (filed, findings, head, issue, kind, pass, projectRoot, pullRequest, records, repository, reproduced, reproduction, risk, triedToBreak)
          PullRequest_agent-->>PullRequest: JudgeFindings_rounds, afterCi, decision, filed, filedIssues, gateLine, lastReviewed, pass, record, records, reproduceRequest, reproduced, toReproduce, verdict
          PullRequest->>PullRequest_agent: FixFindings (branch, checkout, filed, fixed, head, issue, laneBrief, projectRoot, pullRequest, repository, verdict)
          PullRequest_agent-->>PullRequest: FixFindings_rounds, filed, filedIssues, fixed, fixedHead, fixedIds, head
          Note over PullRequest: again: WaitForCi —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: WaitForCi —timedOut→ MarkWaiting
          Note over PullRequest: again: WaitForCi —failed→ MarkWaiting
          Note over PullRequest: again: WaitForCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: NameRisk —failed→ MarkWaiting
          Note over PullRequest: again: NameRisk —checkFailed→ MarkWaiting
          Note over PullRequest: again: RepairCi —repaired→ WaitForCi
          Note over PullRequest: again: RepairCi —failed→ MarkWaiting
          Note over PullRequest: again: RepairCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —rerun→ WaitForCi
          Note over PullRequest: again: RerunFailedJobs —failed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —checkFailed→ MarkWaiting
          Note over PullRequest: again: MarkWaiting —failed→ HandBack
          Note over PullRequest: again: MarkWaiting —checkFailed→ HandBack
          Note over PullRequest: again: ReviewPullRequest —failed→ MarkWaiting
          Note over PullRequest: again: ReviewPullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —merged→ HandBack
          Note over PullRequest: again: MergePullRequest —headMoved→ WaitForCi
          Note over PullRequest: again: MergePullRequest —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —failed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: PostRecord —recordPosted→ HandBack
          Note over PullRequest: again: PostRecord —failed→ MarkWaiting
          Note over PullRequest: again: PostRecord —checkFailed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —merge→ RouteByKind
          Note over PullRequest: again: JudgeFindings —reverify→ FixFindings
          Note over PullRequest: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over PullRequest: again: JudgeFindings —waitingOnHuman→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —failed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —checkFailed→ MarkWaiting
          Note over PullRequest: again: FixFindings —fixed→ WaitForCi
          Note over PullRequest: again: FixFindings —failed→ MarkWaiting
          Note over PullRequest: again: FixFindings —checkFailed→ MarkWaiting
        PullRequest-->>-Repository: merged | passed | waitingOnHuman (RunIssueGate joins)
      end
      Shared-->>Repository: WaitForLowerRelease reads repositories/*.json
      Repository->>Repository_agent: PrepareVersion (checkout, laneBrief, mechanics, projectRoot, repository, results)
      Repository_agent-->>Repository: PrepareVersion_rounds, releaseStatus, version, versionHead, versionPullRequest
      Shared-->>Repository: RecordIssueGate reads gates/*.json
      loop each item of [params.id]
        Repository->>+PullRequest: RunVersionGate spawns PullRequest (id, kind, repository, checkout, laneBrief, reviewerBrief, projectRoot, branch, pullRequest, headSha, issue, riskNote)
          PullRequest->>PullRequest_agent: WaitForCi (afterCi, attempts, head, pullRequest, repository)
          PullRequest_agent-->>PullRequest: WaitForCi_rounds, attempts, ci
          PullRequest->>PullRequest_agent: NameRisk (head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, repository, riskNote, verdict)
          PullRequest_agent-->>PullRequest: NameRisk_rounds, risk, riskAreas
          PullRequest->>PullRequest_agent: RepairCi (branch, checkout, ci, filed, head, issue, laneBrief, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RepairCi_rounds, filed, filedIssues, head, repairedHead, repairedJobs
          PullRequest->>PullRequest_agent: RerunFailedJobs (ci, filed, head, projectRoot, pullRequest, repository)
          PullRequest_agent-->>PullRequest: RerunFailedJobs_rounds, filed, filedIssues, rerun
          PullRequest->>PullRequest_agent: MarkWaiting (attempts, ci, head, issue, kind, projectRoot, pullRequest, records, repository, verdict)
          PullRequest_agent-->>PullRequest: MarkWaiting_rounds, waiting
          PullRequest->>PullRequest_agent: ReviewPullRequest (filed, head, issue, kind, lastReviewed, pass, projectRoot, pullRequest, records, repository, reproduceRequest, reviewerBrief, risk, riskAreas)
          PullRequest_agent-->>PullRequest: ReviewPullRequest_rounds, filed, filedIssues, findings, reproduction, reviewedHead, triedToBreak
          PullRequest->>PullRequest_agent: MergePullRequest (attempts, head, issue, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: MergePullRequest_rounds, afterCi, attempts, head, merge, mergeCommit, outcome, reproduceRequest, reproduced
          PullRequest->>PullRequest_agent: PostRecord (head, projectRoot, pullRequest, records, repository)
          PullRequest_agent-->>PullRequest: PostRecord_rounds, outcome, recordUrl
          PullRequest->>Shared: HandBack writes gates/*.json
          PullRequest->>PullRequest_agent: JudgeFindings (filed, findings, head, issue, kind, pass, projectRoot, pullRequest, records, repository, reproduced, reproduction, risk, triedToBreak)
          PullRequest_agent-->>PullRequest: JudgeFindings_rounds, afterCi, decision, filed, filedIssues, gateLine, lastReviewed, pass, record, records, reproduceRequest, reproduced, toReproduce, verdict
          PullRequest->>PullRequest_agent: FixFindings (branch, checkout, filed, fixed, head, issue, laneBrief, projectRoot, pullRequest, repository, verdict)
          PullRequest_agent-->>PullRequest: FixFindings_rounds, filed, filedIssues, fixed, fixedHead, fixedIds, head
          Note over PullRequest: again: WaitForCi —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: WaitForCi —timedOut→ MarkWaiting
          Note over PullRequest: again: WaitForCi —failed→ MarkWaiting
          Note over PullRequest: again: WaitForCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: NameRisk —failed→ MarkWaiting
          Note over PullRequest: again: NameRisk —checkFailed→ MarkWaiting
          Note over PullRequest: again: RepairCi —repaired→ WaitForCi
          Note over PullRequest: again: RepairCi —failed→ MarkWaiting
          Note over PullRequest: again: RepairCi —checkFailed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —rerun→ WaitForCi
          Note over PullRequest: again: RerunFailedJobs —failed→ MarkWaiting
          Note over PullRequest: again: RerunFailedJobs —checkFailed→ MarkWaiting
          Note over PullRequest: again: MarkWaiting —failed→ HandBack
          Note over PullRequest: again: MarkWaiting —checkFailed→ HandBack
          Note over PullRequest: again: ReviewPullRequest —failed→ MarkWaiting
          Note over PullRequest: again: ReviewPullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —merged→ HandBack
          Note over PullRequest: again: MergePullRequest —headMoved→ WaitForCi
          Note over PullRequest: again: MergePullRequest —attemptsSpent→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —failed→ MarkWaiting
          Note over PullRequest: again: MergePullRequest —checkFailed→ MarkWaiting
          Note over PullRequest: again: PostRecord —recordPosted→ HandBack
          Note over PullRequest: again: PostRecord —failed→ MarkWaiting
          Note over PullRequest: again: PostRecord —checkFailed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —merge→ RouteByKind
          Note over PullRequest: again: JudgeFindings —reverify→ FixFindings
          Note over PullRequest: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over PullRequest: again: JudgeFindings —waitingOnHuman→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —failed→ MarkWaiting
          Note over PullRequest: again: JudgeFindings —checkFailed→ MarkWaiting
          Note over PullRequest: again: FixFindings —fixed→ WaitForCi
          Note over PullRequest: again: FixFindings —failed→ MarkWaiting
          Note over PullRequest: again: FixFindings —checkFailed→ MarkWaiting
        PullRequest-->>-Repository: merged | passed | waitingOnHuman (RunVersionGate joins)
      end
      Repository->>Repository_agent: MarkReleaseWaiting (mechanics, npm, projectRoot, publish, repository, results, versionPullRequest)
      Repository_agent-->>Repository: MarkReleaseWaiting_rounds, releaseWaiting
      Shared-->>Repository: RecordVersionGate reads gates/version-*.json
      Shared-->>Repository: CheckReleaseHolds reads repositories/*.json
      Repository->>Repository_agent: AskFirstPublish (lower-releases.json, mechanics, projectRoot, repository, version)
      Repository_agent-->>Repository: AskFirstPublish_rounds, releaseWaiting
      Repository->>Repository_agent: HoldRelease (lower-releases.json, projectRoot, repository, version)
      Repository_agent-->>Repository: HoldRelease_rounds, releaseWaiting
      Repository->>Repository_agent: MergeVersion (headMoves, repository, versionHead, versionPullRequest)
      Repository_agent-->>Repository: MergeVersion_rounds, headMoves, releaseMerge, versionHead
      Repository->>Repository_agent: WaitForPublish (mechanics, publishReruns, releaseMerge, repository, version)
      Repository_agent-->>Repository: WaitForPublish_rounds, publish, publishReruns
      Repository->>Repository_agent: ConfirmVersions (version)
      Repository_agent-->>Repository: ConfirmVersions_rounds, npm, releaseStatus, versions
      Repository->>Repository_agent: AskTrustedPublisher (mechanics, projectRoot, publish, repository, version, versionPullRequest)
      Repository_agent-->>Repository: AskTrustedPublisher_rounds, releaseWaiting
      Repository->>Repository_agent: RerunPublishJob (filed, projectRoot, publish, repository)
      Repository_agent-->>Repository: RerunPublishJob_rounds, filed, filedIssues, publishRerun
      Note over Repository: again: ClaimIssue —alreadyClaimed→ PickNextIssue
      Note over Repository: again: ClaimIssue —checkFailed→ MarkIssueWaiting
      Note over Repository: again: AskBranchName —named→ PickNextIssue
      Note over Repository: again: FixIssue —failed→ MarkIssueWaiting
      Note over Repository: again: FixIssue —checkFailed→ MarkIssueWaiting
      Note over Repository: again: MarkIssueWaiting —failed→ RecordIssueWaiting
      Note over Repository: again: MarkIssueWaiting —checkFailed→ RecordIssueWaiting
      Note over Repository: again: MarkRestWaiting —marked→ CheckRelease
      Note over Repository: again: MarkRestWaiting —failed→ CheckRelease
      Note over Repository: again: MarkRestWaiting —checkFailed→ CheckRelease
      Note over Repository: again: RunIssueGate —childFailed→ MarkIssueWaiting
      Note over Repository: again: WaitForLowerRelease —lowerReleased→ FixIssue
      Note over Repository: again: WaitForLowerRelease —lowerBlocked→ MarkIssueWaiting
      Note over Repository: again: RecordIssueWaiting —recorded→ PickNextIssue
      Note over Repository: again: PrepareVersion —nothingReleasable→ CloseRepository
      Note over Repository: again: PrepareVersion —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: RecordIssueGate —merged→ PickNextIssue
      Note over Repository: again: RecordIssueGate —waitingOnHuman→ PickNextIssue
      Note over Repository: again: RunVersionGate —childFailed→ MarkReleaseWaiting
      Note over Repository: again: MarkReleaseWaiting —marked→ CloseRepository
      Note over Repository: again: MarkReleaseWaiting —failed→ CloseRepository
      Note over Repository: again: MarkReleaseWaiting —checkFailed→ CloseRepository
      Note over Repository: again: RecordVersionGate —waitingOnHuman→ CloseRepository
      Note over Repository: again: AskFirstPublish —commented→ CloseRepository
      Note over Repository: again: AskFirstPublish —failed→ CloseRepository
      Note over Repository: again: AskFirstPublish —checkFailed→ CloseRepository
      Note over Repository: again: HoldRelease —commented→ CloseRepository
      Note over Repository: again: HoldRelease —failed→ CloseRepository
      Note over Repository: again: HoldRelease —checkFailed→ CloseRepository
      Note over Repository: again: MergeVersion —headMoved→ RunVersionGate
      Note over Repository: again: MergeVersion —headKeepsMoving→ MarkReleaseWaiting
      Note over Repository: again: MergeVersion —failed→ MarkReleaseWaiting
      Note over Repository: again: MergeVersion —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —publishFailed→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —expired→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —timedOut→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —failed→ MarkReleaseWaiting
      Note over Repository: again: WaitForPublish —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: ConfirmVersions —served→ CloseRepository
      Note over Repository: again: ConfirmVersions —notServed→ MarkReleaseWaiting
      Note over Repository: again: ConfirmVersions —failed→ MarkReleaseWaiting
      Note over Repository: again: ConfirmVersions —checkFailed→ MarkReleaseWaiting
      Note over Repository: again: AskTrustedPublisher —commented→ CloseRepository
      Note over Repository: again: AskTrustedPublisher —failed→ CloseRepository
      Note over Repository: again: AskTrustedPublisher —checkFailed→ CloseRepository
      Note over Repository: again: RerunPublishJob —rerun→ WaitForPublish
      Note over Repository: again: RerunPublishJob —failed→ MarkReleaseWaiting
      Note over Repository: again: RerunPublishJob —checkFailed→ MarkReleaseWaiting
    Repository-->>-Followup: released | nothingToRelease | waitingOnHuman (RunRepositories joins)
  end
  Followup->>Followup_agent: WriteNote (handoff-note.md, filedList, fixedList, issueTable, noteReason, projectRoot, waitingList)
  Followup_agent-->>Followup: handoff-note.md, WriteNote_rounds
  Followup->>Followup_agent: PublishNote (handoff-note.md, notePath, projectRoot, rootPullRequest, rootTicket)
  Followup_agent-->>Followup: PublishNote_rounds, notePublished
  Followup->>Followup_agent: MarkRootTicket (projectRoot, rootTicket, rootTicketKind, waitingList)
  Followup_agent-->>Followup: MarkRootTicket_rounds, ticketMark
  Note over Followup: again: CheckpointRoot —checkpointed→ DecideNote
  Note over Followup: again: CheckpointRoot —failed→ DecideNote
  Note over Followup: again: CheckpointRoot —checkFailed→ DecideNote
  Note over Followup: again: DecideNote —failed→ CheckWaiting
  Note over Followup: again: DecideNote —checkFailed→ CheckWaiting
  Note over Followup: again: RunRepositories —repositoriesDone→ GatherResults
  Note over Followup: again: RunRepositories —childFailed→ GatherResults
  Note over Followup: again: WriteNote —failed→ CheckWaiting
  Note over Followup: again: WriteNote —checkFailed→ CheckWaiting
  Note over Followup: again: PublishNote —notePublished→ CheckWaiting
  Note over Followup: again: PublishNote —failed→ CheckWaiting
  Note over Followup: again: PublishNote —checkFailed→ CheckWaiting
  Note over Followup: again: MarkRootTicket —marked→ ReportToHuman
  Note over Followup: again: MarkRootTicket —failed→ ReportToHuman
  Note over Followup: again: MarkRootTicket —checkFailed→ ReportToHuman
