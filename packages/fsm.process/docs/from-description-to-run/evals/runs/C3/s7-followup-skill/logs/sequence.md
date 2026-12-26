%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  participant Shared as Run's shared data
  actor Person
  participant Release as Release
  participant Release_agent as Release agent
  FollowUp->>FollowUp_agent: CollectIssues (gitHost, request, rootRepo)
  FollowUp_agent-->>FollowUp: CollectIssues_rounds, claimed, found, laneResults, plan, releaseResults, rootTicket, setAside, waitingAccess, waitingRest
  FollowUp->>FollowUp_agent: PrepareRepositories (checkoutsDir, inCloud, plan)
  FollowUp_agent-->>FollowUp: PrepareRepositories_rounds, repositories, unreachable, waitingAccess
  FollowUp->>FollowUp_agent: ReportNothingToDo (report.md, rootTicket, setAside)
  FollowUp_agent-->>FollowUp: report.md, ReportNothingToDo_rounds, postedLink
  FollowUp->>FollowUp_agent: BriefLanes (lane-brief.md, batchSize, briefsDir, plan, repositories)
  FollowUp_agent-->>FollowUp: lane-brief.md, BriefLanes_rounds, lanes, lanesToRun
  Note over FollowUp: HandOff
  FollowUp->>FollowUp_agent: CheckpointRootTicket (laneResults, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: CheckpointRootTicket_rounds, noteReason, progress, progressLink
  FollowUp->>FollowUp_agent: WriteNote (handoff-note.md, laneResults, noteReason, progress, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: handoff-note.md, WriteNote_rounds, note, noteCommit, noteLink, notePath
  FollowUp->>FollowUp_agent: MarkRootTicket (laneResults, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: MarkRootTicket_rounds, mark, markedAs, wayfinder
  FollowUp->>FollowUp_agent: ReportToHuman (report.md, laneResults, mark, note, progress, releaseResults, rootTicket, setAside, waitingAccess, waitingRest, waits)
  FollowUp_agent-->>FollowUp: report.md, ReportToHuman_rounds
  Note over FollowUp: again: CheckpointRootTicket —checkFailed→ CheckMark
  Note over FollowUp: again: CheckpointRootTicket —failed→ CheckMark
  Note over FollowUp: again: WriteNote —noteWritten→ CheckMark
  Note over FollowUp: again: WriteNote —checkFailed→ CheckMark
  Note over FollowUp: again: WriteNote —failed→ CheckMark
  Note over FollowUp: again: MarkRootTicket —marked→ ReportToHuman
  Note over FollowUp: again: MarkRootTicket —checkFailed→ ReportToHuman
  Note over FollowUp: again: MarkRootTicket —failed→ ReportToHuman
  Note over FollowUp: Lanes
  loop each item of vars.lanesToRun
    FollowUp->>+Lane: RunLanes spawns Lane (id, repository, checkout, issues, from, earlier, usedBranches, branch, brief, batchSize, rootRepo, briefsDir, gitHost, ciWaitMs)
      Note over Lane: ResolveIssue
      Lane->>Lane_agent: FixIssue (batch, branch, ciWaitMs, filed, issue, previousMerge, results)
      Lane_agent-->>Lane: FixIssue_rounds, blockedBy, branchHeld, ci, filed, fixedInGate, handback, head, lastReviewedSha, newIssues, openPullRequest, passesUsed, pullRequest, records, ref, tests, unblockSteps, waitReason, waitSteps
      loop each item of [vars.handback]
        Lane->>+Gate: RunGate spawns Gate (repository, checkout, rootRepo, briefsDir, gitHost, ciWaitMs, id, pullRequest, headSha, ticket, risk, passesUsed, earlierRecords, lastReviewedSha)
          Gate->>Gate_agent: ReviewChange (briefsDir, headSha, lastReviewedSha, pass, records, reproduction, risk)
          Gate_agent-->>Gate: ReviewChange_rounds, findings, reviewedSha
          Gate->>Shared: PublishVerdict writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (filed, findings, fixedInGate, headSha, pass, records)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, filedNow, gateLine, judged, lastReviewedSha, mergeLine, pass, records, reproduction, request, steps, verdict, waitReason, waitSteps
          Gate->>Gate_agent: FixCritical (ciWaitMs, fixedInGate, headSha, pass, verdict)
          Gate_agent-->>Gate: FixCritical_rounds, blockedBy, ci, fixedInGate, fixedSha, headSha, pass, unblockSteps, waitReason, waitSteps
          Note over Gate: again: ReviewChange —checkFailed→ PublishVerdict
          Note over Gate: again: ReviewChange —failed→ PublishVerdict
          Note over Gate: again: JudgeFindings —merge→ PublishVerdict
          Note over Gate: again: JudgeFindings —reproductionNeeded→ ReviewChange
          Note over Gate: again: JudgeFindings —passesOut→ PublishVerdict
          Note over Gate: again: JudgeFindings —leftToHuman→ PublishVerdict
          Note over Gate: again: JudgeFindings —checkFailed→ PublishVerdict
          Note over Gate: again: JudgeFindings —failed→ PublishVerdict
          Note over Gate: again: FixCritical —fixed→ ReviewChange
          Note over Gate: again: FixCritical —blocked→ PublishVerdict
          Note over Gate: again: FixCritical —checkFailed→ PublishVerdict
          Note over Gate: again: FixCritical —failed→ PublishVerdict
        Gate-->>-Lane: merge | waitingOnHuman (RunGate joins)
      end
      Shared-->>Lane: TakeVerdict reads gates/*.json
      Lane->>Lane_agent: LandPullRequest (verdict.json, branch, ciWaitMs, filed, fixedInGate, handback, issue, position, results)
      Lane_agent-->>Lane: LandPullRequest_rounds, filed, findingsFixed, handback, issueClosed, landIssues, landedRef, mergeCommit, movedTo, position, previousMerge, recordPosted, results, squashedHead
      Note over Lane: again: LandPullRequest —headMoved→ RunGate
      Lane->>Lane_agent: PostWaiting (issue, openPullRequest, waitReason, waitSteps)
      Lane_agent-->>Lane: PostWaiting_rounds, comment, commentLink, postedRef
      Lane->>Shared: PublishLane writes lanes/*.json
      Note over Lane: again: ResolveIssue —merged→ NextIssue
      Note over Lane: again: ResolveIssue —blocked→ PostWaiting
      Note over Lane: again: ResolveIssue —waitingOnHuman→ PostWaiting
      Note over Lane: again: ResolveIssue —checkFailed→ PostWaiting
      Note over Lane: again: ResolveIssue —failed→ PostWaiting
      Note over Lane: again: ResolveIssue —childFailed→ PostWaiting
      Note over Lane: again: PostWaiting —checkFailed→ CheckBranch
      Note over Lane: again: PostWaiting —failed→ CheckBranch
      Note over Lane: again: CheckBranch —branchBlocked→ PublishLane
      Note over Lane: again: CheckBranch —branchFree→ NextIssue
    Lane-->>-FollowUp: finished | blocked (RunLanes joins)
  end
  Shared-->>FollowUp: GatherLanes reads lanes/*.json
  FollowUp->>Person: AskBranchName: asks branch
  Person-->>FollowUp: answers branch
  FollowUp->>FollowUp_agent: SetRestAside (lanesSetAside, waitingRest)
  FollowUp_agent-->>FollowUp: SetRestAside_rounds, restAside, waitingRest
  Note over FollowUp: again: AskBranchName —declined→ CheckNames
  Note over FollowUp: again: CheckNames —nameNeeded→ AskBranchName
  Note over FollowUp: again: CheckNames —lanesNamed→ RunLanes
  Note over FollowUp: again: GiveUpOnNames —gaveUp→ SetRestAside
  Note over FollowUp: again: SetRestAside —checkFailed→ CheckResume
  Note over FollowUp: again: SetRestAside —failed→ CheckResume
  Note over FollowUp: again: CheckResume —resumeLeft→ RunLanes
  loop each item of [vars.lanes[size(vars.releaseResults)]]
    FollowUp->>+Release: ReleaseRepository spawns Release (id, repository, checkout, mechanics, merged, unreleased, rootRepo, briefsDir, gitHost, npmRegistry, ciWaitMs, publishWaitMs, publishCheckEveryMs, npmWaitMs, npmCheckEveryMs)
      Note over Release: Prove
      Release->>Release_agent: FindVersionPullRequest (ciWaitMs, merged, npmRegistry)
      Release_agent-->>Release: FindVersionPullRequest_rounds, ci, fixedInGate, handback, head, lastReviewedSha, needs, noRelease, packages, passesUsed, pullRequest, records, releases, requires, status
      loop each item of [vars.handback]
        Release->>+Gate: RunGate spawns Gate (repository, checkout, rootRepo, briefsDir, gitHost, ciWaitMs, id, pullRequest, headSha, ticket, risk, passesUsed, earlierRecords, lastReviewedSha)
          Gate->>Gate_agent: ReviewChange (briefsDir, headSha, lastReviewedSha, pass, records, reproduction, risk)
          Gate_agent-->>Gate: ReviewChange_rounds, findings, reviewedSha
          Gate->>Shared: PublishVerdict writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (filed, findings, fixedInGate, headSha, pass, records)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, filedNow, gateLine, judged, lastReviewedSha, mergeLine, pass, records, reproduction, request, steps, verdict, waitReason, waitSteps
          Gate->>Gate_agent: FixCritical (ciWaitMs, fixedInGate, headSha, pass, verdict)
          Gate_agent-->>Gate: FixCritical_rounds, blockedBy, ci, fixedInGate, fixedSha, headSha, pass, unblockSteps, waitReason, waitSteps
          Note over Gate: again: ReviewChange —checkFailed→ PublishVerdict
          Note over Gate: again: ReviewChange —failed→ PublishVerdict
          Note over Gate: again: JudgeFindings —merge→ PublishVerdict
          Note over Gate: again: JudgeFindings —reproductionNeeded→ ReviewChange
          Note over Gate: again: JudgeFindings —passesOut→ PublishVerdict
          Note over Gate: again: JudgeFindings —leftToHuman→ PublishVerdict
          Note over Gate: again: JudgeFindings —checkFailed→ PublishVerdict
          Note over Gate: again: JudgeFindings —failed→ PublishVerdict
          Note over Gate: again: FixCritical —fixed→ ReviewChange
          Note over Gate: again: FixCritical —blocked→ PublishVerdict
          Note over Gate: again: FixCritical —checkFailed→ PublishVerdict
          Note over Gate: again: FixCritical —failed→ PublishVerdict
        Gate-->>-Release: merge | waitingOnHuman (RunGate joins)
      end
      Shared-->>Release: TakeVerdict reads gates/*.json
      Release->>Release_agent: MergeVersion (verdict.json, ciWaitMs, fixedInGate, handback)
      Release_agent-->>Release: MergeVersion_rounds, findingsFixed, fixedFindings, handback, mergeCommit, mergeSha, movedTo, recordPosted, waitKind, waitReason, waitSteps
      Note over Release: again: MergeVersion —headMoved→ RunGate
      Note over Release: Publish
      Release->>Release_agent: CheckPublish (mergeSha, packages, reruns)
      Release_agent-->>Release: CheckPublish_rounds, jobCommit, jobError, jobState, nextPublishCheck, packageNotFound, waitKind, waitReason, waitSteps
      Release->>Release_agent: RerunPublish (filed, mergeSha, reruns, waitReason)
      Release_agent-->>Release: RerunPublish_rounds, filed, flakeIssue, rerunCommit, reruns
      Release->>Release_agent: ConfirmVersions (mergeSha, npmRegistry, packages)
      Release_agent-->>Release: ConfirmVersions_rounds, nextNpmCheck, npmCommit, servedVersions, status
      Note over Release: again: PauseForPublish —checkAgain→ CheckPublish
      Note over Release: again: RerunPublish —rerun→ StartPublishWait
      Note over Release: again: PauseForNpm —checkAgain→ ConfirmVersions
      Release->>Shared: PublishRelease writes releases/*.json
      Release->>Release_agent: PostReleaseWaiting (handback, packages, waitKind, waitReason, waitSteps)
      Release_agent-->>Release: PostReleaseWaiting_rounds, comment, commentLink, commentText
      Note over Release: again: Prove —needsUnreleased→ PostReleaseWaiting
      Note over Release: again: Prove —brandNew→ PostReleaseWaiting
      Note over Release: again: Prove —checkFailed→ PostReleaseWaiting
      Note over Release: again: Prove —failed→ PostReleaseWaiting
      Note over Release: again: Prove —childFailed→ PostReleaseWaiting
      Note over Release: again: Publish —served→ PublishRelease
      Note over Release: again: Publish —notFound→ PostReleaseWaiting
      Note over Release: again: Publish —failedAgain→ PostReleaseWaiting
      Note over Release: again: Publish —expired→ PostReleaseWaiting
      Note over Release: again: Publish —notServed→ PostReleaseWaiting
      Note over Release: again: Publish —checkFailed→ PostReleaseWaiting
      Note over Release: again: Publish —failed→ PostReleaseWaiting
      Note over Release: again: PostReleaseWaiting —posted→ PublishRelease
      Note over Release: again: PostReleaseWaiting —checkFailed→ PublishRelease
      Note over Release: again: PostReleaseWaiting —failed→ PublishRelease
    Release-->>-FollowUp: released | nothingToRelease | waitingOnHuman (ReleaseRepository joins)
  end
  Shared-->>FollowUp: NextRelease reads releases/*.json
  Note over FollowUp: again: NextRelease —releaseLeft→ ReleaseRepository
  Note over FollowUp: again: NextRelease —releasesFinished→ HandOff
