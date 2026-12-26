%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  participant Shared as Run's shared data
  participant Lane_agent as Lane agent
  participant Gate as Gate
  participant Gate_agent as Gate agent
  actor Person
  participant LaneWatch as LaneWatch
  participant LaneWatch_agent as LaneWatch agent
  FollowUp->>FollowUp_agent: CollectIssues (docs, request)
  FollowUp_agent-->>FollowUp: CollectIssues_rounds, asideList, claimed, lanes, rootTicket, setAside, wayfinder
  FollowUp->>FollowUp_agent: PrepareRepositories (asideList, docs, lanes, workspace)
  FollowUp_agent-->>FollowUp: PrepareRepositories_rounds, asideList, repositories, unattached
  FollowUp->>FollowUp_agent: HandOffSetAside (report.md, asideList, docs, rootTicket)
  FollowUp_agent-->>FollowUp: report.md, HandOffSetAside_rounds, asideCheckpointUrl
  FollowUp->>FollowUp_agent: StartLanes (lane-brief.md, lanes, repositories, skillFolder)
  FollowUp_agent-->>FollowUp: lane-brief.md, StartLanes_rounds, laneNotes, running
  loop each item of vars.running
    FollowUp->>+Lane: RunLanes spawns Lane (repo, slug, layer, lanes, issues, notes, brief, checkout, sessionBranch, deferredBugs, releaseMechanics, firstPublish, docs, skillFolder, ciWaitMinutes, npmWaitMinutes, maxPasses)
      Lane->>Shared: NextIssue writes lanes/*.json
      Lane->>Lane_agent: FixIssue (branch, brief, checkout, ciWaitMinutes, deferredBugs, docs, filed, issue, issueRef, lastPullRequest, notes, repo)
      Lane_agent-->>Lane: FixIssue_rounds, ci, filed, fixFiled, fixProblem, headSha, needs, pullRequest, tests, ticket, waitingReason
      Note over Lane: Release
      Lane->>Shared: AnyMerged writes lanes/*.json
      Lane->>Lane_agent: OpenVersionPullRequest (brief, checkout, ciWaitMinutes, firstPublish, releaseMechanics, repo, results)
      Lane_agent-->>Lane: OpenVersionPullRequest_rounds, release, releaseDetail, releaseKind, versionCi, versionNeeds, versionProblem, versionPull, versionSha, versions
      loop each item of [{"key": dyn(params.slug + "-version")}]
        Lane->>+Gate: GateVersion spawns Gate (key, kind, repo, ticket, pullRequest, headSha, checkout, branch, brief, note, docs, skillFolder, ciWaitMinutes, maxPasses)
          Gate->>Gate_agent: NameRisk (docs, headSha, note, pullRequest, repo, ticket)
          Gate_agent-->>Gate: NameRisk_rounds, riskNote, risks
          Gate->>Gate_agent: ReviewPullRequest (docs, headSha, lastReviewed, mode, pass, pullRequest, records, repo, reproduceAsk, riskNote, risks, skillFolder, ticket)
          Gate_agent-->>Gate: ReviewPullRequest_rounds, reviewText, reviewedPass, reviewedSha
          Gate->>Shared: HoldGate writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (docs, filed, headSha, maxPasses, pass, pullRequest, records, repo, reviewText, risks, ticket)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, findings, gateLine, judgeFiled, judgedPass, lastReviewed, mode, openProblem, pass, problem, productionPath, recordRow, records, reproduceAsk
          Gate->>Shared: PassGate writes gates/*.json
          Gate->>Gate_agent: ApplyFix (branch, brief, checkout, ciWaitMinutes, decision, docs, filed, findings, fixedFindings, gateLine, headSha, pass, pullRequest, recordRow, repo, ticket)
          Gate_agent-->>Gate: ApplyFix_rounds, applyFiled, applyProblem, filed, fixCi, fixedFindings, fixedSha, headSha, mode, pass, problem
          Note over Gate: again: NameRisk —checkFailed→ HoldGate
          Note over Gate: again: ReviewPullRequest —failed→ HoldGate
          Note over Gate: again: ReviewPullRequest —checkFailed→ HoldGate
          Note over Gate: again: JudgeFindings —reverify→ ApplyFix
          Note over Gate: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over Gate: again: JudgeFindings —waitingOnHuman→ HoldGate
          Note over Gate: again: JudgeFindings —failed→ HoldGate
          Note over Gate: again: JudgeFindings —checkFailed→ HoldGate
          Note over Gate: again: ApplyFix —fixedToMerge→ PassGate
          Note over Gate: again: ApplyFix —fixedToReverify→ ReviewPullRequest
          Note over Gate: again: ApplyFix —ciNotGreen→ HoldGate
          Note over Gate: again: ApplyFix —failed→ HoldGate
          Note over Gate: again: ApplyFix —checkFailed→ HoldGate
        Gate-->>-Lane: mergeDecided | waitingOnHuman (GateVersion joins)
      end
      Lane->>Lane_agent: CommentWaiting (heldPackages, releaseDetail, releaseKind, releaseMechanics, repo, versionPull, versions)
      Lane_agent-->>Lane: CommentWaiting_rounds, release, releaseSteps, waitingComment
      Shared-->>Lane: TakeVersionVerdict reads gates/*-version.json
      Shared-->>Lane: CheckReleaseOrder reads lanes/*.json
      Lane->>Shared: CheckReleaseOrder writes lanes/*.json
      Lane->>Lane_agent: MergeVersion (version-verdict.json, repo, versionPull)
      Lane_agent-->>Lane: MergeVersion_rounds, mergeCommit, mergeProblem, releaseDetail, releaseKind
      Lane->>Lane_agent: AwaitPublish (ciWaitMinutes, mergeCommit, releaseMechanics, repo, reruns, versions)
      Lane_agent-->>Lane: AwaitPublish_rounds, heldPackages, publishError, publishJob, publishRun, releaseDetail, releaseKind
      Lane->>Lane_agent: ConfirmVersions (npmWaitMinutes, versions)
      Lane_agent-->>Lane: ConfirmVersions_rounds, missing, release, releaseDetail, releaseKind, releaseSteps, servedVersions
      Lane->>Lane_agent: RerunPublish (filed, mergeCommit, repo, reruns)
      Lane_agent-->>Lane: RerunPublish_rounds, filed, flakeIssue, reruns
      Note over Lane: again: OpenVersionPullRequest —failed→ CommentWaiting
      Note over Lane: again: OpenVersionPullRequest —checkFailed→ CommentWaiting
      Note over Lane: again: GateVersion —childFailed→ TakeVersionVerdict
      Note over Lane: again: TakeVersionVerdict —waitingOnHuman→ CommentWaiting
      Note over Lane: again: CheckFirstPublish —brandNew→ CommentWaiting
      Note over Lane: again: CheckReleaseOrder —lowerBlocked→ CommentWaiting
      Note over Lane: again: MergeVersion —notMerged→ CommentWaiting
      Note over Lane: again: MergeVersion —failed→ CommentWaiting
      Note over Lane: again: MergeVersion —checkFailed→ CommentWaiting
      Note over Lane: again: AwaitPublish —notFound→ CommentWaiting
      Note over Lane: again: AwaitPublish —publishFailed→ CommentWaiting
      Note over Lane: again: AwaitPublish —failed→ CommentWaiting
      Note over Lane: again: AwaitPublish —checkFailed→ CommentWaiting
      Note over Lane: again: ConfirmVersions —notServed→ CommentWaiting
      Note over Lane: again: ConfirmVersions —failed→ CommentWaiting
      Note over Lane: again: ConfirmVersions —checkFailed→ CommentWaiting
      Note over Lane: again: RerunPublish —rerun→ AwaitPublish
      Note over Lane: again: RerunPublish —failed→ CommentWaiting
      Note over Lane: again: RerunPublish —checkFailed→ CommentWaiting
      Lane->>Shared: CloseLane writes lanes/*.json
      loop each item of [{"key": dyn(slug(vars.issueRef))}]
        Lane->>+Gate: GatePullRequest spawns Gate (key, kind, repo, ticket, pullRequest, headSha, checkout, branch, brief, note, docs, skillFolder, ciWaitMinutes, maxPasses)
          Gate->>Gate_agent: NameRisk (docs, headSha, note, pullRequest, repo, ticket)
          Gate_agent-->>Gate: NameRisk_rounds, riskNote, risks
          Gate->>Gate_agent: ReviewPullRequest (docs, headSha, lastReviewed, mode, pass, pullRequest, records, repo, reproduceAsk, riskNote, risks, skillFolder, ticket)
          Gate_agent-->>Gate: ReviewPullRequest_rounds, reviewText, reviewedPass, reviewedSha
          Gate->>Shared: HoldGate writes gates/*.json
          Gate->>Gate_agent: JudgeFindings (docs, filed, headSha, maxPasses, pass, pullRequest, records, repo, reviewText, risks, ticket)
          Gate_agent-->>Gate: JudgeFindings_rounds, decision, filed, findings, gateLine, judgeFiled, judgedPass, lastReviewed, mode, openProblem, pass, problem, productionPath, recordRow, records, reproduceAsk
          Gate->>Shared: PassGate writes gates/*.json
          Gate->>Gate_agent: ApplyFix (branch, brief, checkout, ciWaitMinutes, decision, docs, filed, findings, fixedFindings, gateLine, headSha, pass, pullRequest, recordRow, repo, ticket)
          Gate_agent-->>Gate: ApplyFix_rounds, applyFiled, applyProblem, filed, fixCi, fixedFindings, fixedSha, headSha, mode, pass, problem
          Note over Gate: again: NameRisk —checkFailed→ HoldGate
          Note over Gate: again: ReviewPullRequest —failed→ HoldGate
          Note over Gate: again: ReviewPullRequest —checkFailed→ HoldGate
          Note over Gate: again: JudgeFindings —reverify→ ApplyFix
          Note over Gate: again: JudgeFindings —reproduce→ ReviewPullRequest
          Note over Gate: again: JudgeFindings —waitingOnHuman→ HoldGate
          Note over Gate: again: JudgeFindings —failed→ HoldGate
          Note over Gate: again: JudgeFindings —checkFailed→ HoldGate
          Note over Gate: again: ApplyFix —fixedToMerge→ PassGate
          Note over Gate: again: ApplyFix —fixedToReverify→ ReviewPullRequest
          Note over Gate: again: ApplyFix —ciNotGreen→ HoldGate
          Note over Gate: again: ApplyFix —failed→ HoldGate
          Note over Gate: again: ApplyFix —checkFailed→ HoldGate
        Gate-->>-Lane: mergeDecided | waitingOnHuman (GatePullRequest joins)
      end
      Lane->>Lane_agent: MarkWaiting (issueRef, pullRequest, repo, results, waitingReason)
      Lane_agent-->>Lane: MarkWaiting_rounds, blocker, leftOpen, results, waitingRef, waitingSteps
      Shared-->>Lane: TakeVerdict reads gates/*.json
      Lane->>Person: AskBranchName: asks branch
      Person-->>Lane: answers branch
      Lane->>Shared: AskBranchName writes lanes/*.json
      loop each item of [{"slug": dyn(params.slug)}]
        Lane->>+LaneWatch: AskBranchName spawns LaneWatch (slug, repo, pullRequest, lanes)
          Shared-->>LaneWatch: LookAtLanes reads lanes/*.json
          LaneWatch->>LaneWatch_agent: CheckBlocker (others.json, pullRequest, repo)
          LaneWatch_agent-->>LaneWatch: CheckBlocker_rounds, blockerState, quietBefore
          Note over LaneWatch: again: CheckBlocker —stillOpen→ LookAtLanes
          Note over LaneWatch: again: CheckBlocker —checkFailed→ LookAtLanes
          Note over LaneWatch: again: CheckBlocker —failed→ LookAtLanes
        LaneWatch-->>-Lane: everyoneElseDone | blockerMerged (AskBranchName joins)
      end
      Shared-->>Lane: CheckLanding reads lanes/*.json
      Lane->>Shared: CheckLanding writes lanes/*.json
      Lane->>Lane_agent: SettleMerged (blocker, docs, issueRef, repo)
      Lane_agent-->>Lane: SettleMerged_rounds, lastPullRequest, settledHead, settledIssue
      Lane->>Lane_agent: MarkUnstarted (blocker, issues, repo, results)
      Lane_agent-->>Lane: MarkUnstarted_rounds, markedRefs, results
      Lane->>Lane_agent: MergePullRequest (verdict.json, issueRef, pullRequest, repo, results)
      Lane_agent-->>Lane: MergePullRequest_rounds, closedIssue, lastPullRequest, mergedAs, recordUrl, refusal, results, waitingReason
      Note over Lane: again: FixIssue —failed→ MarkWaiting
      Note over Lane: again: FixIssue —checkFailed→ MarkWaiting
      Note over Lane: again: Release —served→ CloseLane
      Note over Lane: again: Release —nothingToRelease→ CloseLane
      Note over Lane: again: Release —commented→ CloseLane
      Note over Lane: again: Release —failed→ CloseLane
      Note over Lane: again: Release —checkFailed→ CloseLane
      Note over Lane: again: GatePullRequest —childFailed→ TakeVerdict
      Note over Lane: again: GatePullRequest —failed→ CloseLane
      Note over Lane: again: MarkWaiting —laneFree→ NextIssue
      Note over Lane: again: MarkWaiting —lastIssueWaiting→ Release
      Note over Lane: again: MarkWaiting —failed→ Release
      Note over Lane: again: MarkWaiting —checkFailed→ Release
      Note over Lane: again: TakeVerdict —waitingOnHuman→ MarkWaiting
      Note over Lane: again: TakeVerdict —failed→ CloseLane
      Note over Lane: again: AskBranchName —branchGiven→ NextIssue
      Note over Lane: again: AskBranchName —unanswered→ MarkUnstarted
      Note over Lane: again: AskBranchName —childFailed→ MarkUnstarted
      Note over Lane: again: AskBranchName —failed→ CloseLane
      Note over Lane: again: CheckLanding —lowerBlocked→ MarkWaiting
      Note over Lane: again: CheckLanding —failed→ CloseLane
      Note over Lane: again: SettleMerged —settled→ NextIssue
      Note over Lane: again: SettleMerged —failed→ NextIssue
      Note over Lane: again: SettleMerged —checkFailed→ NextIssue
      Note over Lane: again: MarkUnstarted —marked→ Release
      Note over Lane: again: MarkUnstarted —failed→ Release
      Note over Lane: again: MarkUnstarted —checkFailed→ Release
      Note over Lane: again: MergePullRequest —merged→ NextIssue
      Note over Lane: again: MergePullRequest —notMerged→ MarkWaiting
      Note over Lane: again: MergePullRequest —failed→ MarkWaiting
      Note over Lane: again: MergePullRequest —checkFailed→ MarkWaiting
    Lane-->>-FollowUp: laneDone (RunLanes joins)
  end
  Shared-->>FollowUp: GatherResults reads lanes/*.json
  FollowUp->>FollowUp_agent: HandOff (report.md, results.json, asideList, docs, rootTicket, waiting, wayfinder)
  FollowUp_agent-->>FollowUp: report.md, HandOff_rounds, checkpointUrl, label, notePath
  Note over FollowUp: again: PrepareRepositories —nothingToDo→ HandOffSetAside
  Note over FollowUp: again: RunLanes —childFailed→ GatherResults
