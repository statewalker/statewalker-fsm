```mermaid
%% FollowUp
sequenceDiagram
  participant FollowUp as FollowUp
  participant FollowUp_agent as FollowUp agent
  participant Lane as Lane
  actor Person
  participant Lane_agent as Lane agent
  participant Shared as Run's shared data
  participant Gate as Gate
  participant Gate_agent as Gate agent
  FollowUp->>FollowUp_agent: Collect
  FollowUp_agent-->>FollowUp: Collect_rounds, found, lanes, rootTicket, setAside
  FollowUp->>FollowUp_agent: Claim (lanes, sessionBranch, setAside)
  FollowUp_agent-->>FollowUp: Claim_rounds, claims, lanes, setAside
  FollowUp->>FollowUp_agent: Prepare (lanes, workspace)
  FollowUp_agent-->>FollowUp: Prepare_rounds, preparations
  FollowUp->>FollowUp_agent: Brief (lane-brief.md, laneBrief, lanes, preparations, sessionBranch)
  FollowUp_agent-->>FollowUp: lane-brief.md, Brief_rounds
  loop each item of vars.lanes
    FollowUp->>+Lane: Lanes spawns Lane (id, repo, issues, checkout, branch, mechanics, project, brief, reviewerBrief, maxPasses)
      Lane->>Person: AskBranch: asks branch
      Person-->>Lane: answers branch
      Lane->>Lane_agent: WorkIssue (issue)
      Lane_agent-->>Lane: WorkIssue_rounds, branchBlocked, handback, outcome
      Lane->>Lane_agent: OpenVersion
      Lane_agent-->>Lane: OpenVersion_rounds, version, versionProblem
      Lane->>Shared: HandBack writes lanes/*.json
      loop each item of [vars.handback]
        Lane->>+Gate: GateIssue spawns Gate (id, repo, pr, sha, ticket, checkout, project, reviewerBrief, maxPasses)
          Gate->>Gate_agent: NameRisk
          Gate_agent-->>Gate: NameRisk_rounds, asked, filed, fixed, headSha, pass, risk
          Gate->>Gate_agent: Review (review.md, headSha, pass, question, reviewed, risk)
          Gate_agent-->>Gate: review.md, Review_rounds, findings, reviewed
          Gate->>Gate_agent: Park (why)
          Gate_agent-->>Gate: Park_rounds, parked
          Gate->>Gate_agent: Judge (record.md, review.md, asked, filed, findings, headSha, pass, reviewed, risk)
          Gate_agent-->>Gate: record.md, Judge_rounds, asked, decision, filed, judged, question, steps, why
          Gate->>Shared: RecordGate writes gates/*.json
          Gate->>Gate_agent: Fix (review.md, fixed, headSha, judged)
          Gate_agent-->>Gate: Fix_rounds, fix, fixed, headSha, why
          Note over Gate: again: NameRisk —failed→ Park
          Note over Gate: again: Review —checkFailed→ Park
          Note over Gate: again: Review —failed→ Park
          Note over Gate: again: Park —checkFailed→ RecordGate
          Note over Gate: again: Park —failed→ RecordGate
          Note over Gate: again: Judge —passesSpent→ Park
          Note over Gate: again: Judge —mergeAfterFix→ Fix
          Note over Gate: again: Judge —merge→ RecordGate
          Note over Gate: again: Judge —reproduce→ Review
          Note over Gate: again: Judge —waitOnHuman→ Park
          Note over Gate: again: Judge —checkFailed→ Park
          Note over Gate: again: Judge —failed→ Park
          Note over Gate: again: Fix —cannotFix→ Park
          Note over Gate: again: Fix —checkFailed→ Park
          Note over Gate: again: Fix —failed→ Park
          Note over Gate: again: AfterFix —mergeNow→ RecordGate
          Note over Gate: again: AfterFix —recheck→ Review
        Gate-->>-Lane: cleared | waiting (GateIssue joins)
      end
      Shared-->>Lane: IssueVerdict reads gates/*-*.json
      Lane->>Lane_agent: LandIssue (gate, handback, issue, outcome)
      Lane_agent-->>Lane: LandIssue_rounds, branchBlocked, landing, outcome
      Note over Lane: again: AskBranch —renamed→ NextIssue
      Note over Lane: again: AskBranch —keptBlocked→ NextIssue
      Note over Lane: again: WorkIssue —checkFailed→ LogIssue
      Note over Lane: again: WorkIssue —failed→ LogIssue
      Note over Lane: again: OpenVersion —versioned→ HandBack
      Note over Lane: again: OpenVersion —nothingToRelease→ HandBack
      Note over Lane: again: OpenVersion —checkFailed→ HandBack
      Note over Lane: again: OpenVersion —failed→ HandBack
      Note over Lane: again: GateIssue —childFailed→ LogIssue
      Note over Lane: again: LogIssue —logged→ NextIssue
      Note over Lane: again: IssueVerdict —held→ LogIssue
      Note over Lane: again: LandIssue —landed→ LogIssue
      Note over Lane: again: LandIssue —refused→ LogIssue
      Note over Lane: again: LandIssue —checkFailed→ LogIssue
      Note over Lane: again: LandIssue —failed→ LogIssue
    Lane-->>-FollowUp: handedBack (Lanes joins)
  end
  Shared-->>FollowUp: Gather reads lanes/*.json
  loop each item of [vars.release]
    FollowUp->>+Gate: GateRelease spawns Gate (id, repo, pr, sha, ticket, checkout, project, reviewerBrief, maxPasses)
      Gate->>Gate_agent: NameRisk
      Gate_agent-->>Gate: NameRisk_rounds, asked, filed, fixed, headSha, pass, risk
      Gate->>Gate_agent: Review (review.md, headSha, pass, question, reviewed, risk)
      Gate_agent-->>Gate: review.md, Review_rounds, findings, reviewed
      Gate->>Gate_agent: Park (why)
      Gate_agent-->>Gate: Park_rounds, parked
      Gate->>Gate_agent: Judge (record.md, review.md, asked, filed, findings, headSha, pass, reviewed, risk)
      Gate_agent-->>Gate: record.md, Judge_rounds, asked, decision, filed, judged, question, steps, why
      Gate->>Shared: RecordGate writes gates/*.json
      Gate->>Gate_agent: Fix (review.md, fixed, headSha, judged)
      Gate_agent-->>Gate: Fix_rounds, fix, fixed, headSha, why
      Note over Gate: again: NameRisk —failed→ Park
      Note over Gate: again: Review —checkFailed→ Park
      Note over Gate: again: Review —failed→ Park
      Note over Gate: again: Park —checkFailed→ RecordGate
      Note over Gate: again: Park —failed→ RecordGate
      Note over Gate: again: Judge —passesSpent→ Park
      Note over Gate: again: Judge —mergeAfterFix→ Fix
      Note over Gate: again: Judge —merge→ RecordGate
      Note over Gate: again: Judge —reproduce→ Review
      Note over Gate: again: Judge —waitOnHuman→ Park
      Note over Gate: again: Judge —checkFailed→ Park
      Note over Gate: again: Judge —failed→ Park
      Note over Gate: again: Fix —cannotFix→ Park
      Note over Gate: again: Fix —checkFailed→ Park
      Note over Gate: again: Fix —failed→ Park
      Note over Gate: again: AfterFix —mergeNow→ RecordGate
      Note over Gate: again: AfterFix —recheck→ Review
    Gate-->>-FollowUp: cleared | waiting (GateRelease joins)
  end
  Shared-->>FollowUp: ReleaseVerdict reads gates/release-*.json
  FollowUp->>FollowUp_agent: Checkpoint (progress.md, results, rootTicket)
  FollowUp_agent-->>FollowUp: Checkpoint_rounds, checkpoint
  FollowUp->>FollowUp_agent: AskHuman (release, waitingFor)
  FollowUp_agent-->>FollowUp: AskHuman_rounds, comment, releaseOutcome
  FollowUp->>FollowUp_agent: Publish (gate, release)
  FollowUp_agent-->>FollowUp: Publish_rounds, published, releaseOutcome, waitingFor
  FollowUp->>FollowUp_agent: WriteNote (handoff.md, progress.md, checkpoint, results, waiting)
  FollowUp_agent-->>FollowUp: handoff.md, WriteNote_rounds
  FollowUp->>FollowUp_agent: PostNote (handoff.md, rootPullRequest, rootTicket, sessionBranch)
  FollowUp_agent-->>FollowUp: PostNote_rounds, note
  FollowUp->>FollowUp_agent: FlagTicket (rootTicket, waiting)
  FollowUp_agent-->>FollowUp: FlagTicket_rounds, flagged
  Note over FollowUp: again: ReleaseVerdict —held→ LogRelease
  Note over FollowUp: again: LogRelease —logged→ NextRelease
  Note over FollowUp: again: Checkpoint —checkFailed→ NeedsHuman
  Note over FollowUp: again: Checkpoint —failed→ NeedsHuman
  Note over FollowUp: again: AskHuman —asked→ LogRelease
  Note over FollowUp: again: AskHuman —checkFailed→ LogRelease
  Note over FollowUp: again: AskHuman —failed→ LogRelease
  Note over FollowUp: again: Publish —released→ LogRelease
  Note over FollowUp: again: Publish —untrusted→ AskHuman
  Note over FollowUp: again: Publish —unserved→ LogRelease
  Note over FollowUp: again: Publish —checkFailed→ LogRelease
  Note over FollowUp: again: Publish —failed→ LogRelease
  Note over FollowUp: again: WriteNote —checkFailed→ NeedsHuman
  Note over FollowUp: again: WriteNote —failed→ NeedsHuman
  Note over FollowUp: again: NeedsHuman —clear→ Report
  Note over FollowUp: again: PostNote —linked→ NeedsHuman
  Note over FollowUp: again: PostNote —checkFailed→ NeedsHuman
  Note over FollowUp: again: PostNote —failed→ NeedsHuman
  Note over FollowUp: again: FlagTicket —flagged→ Report
  Note over FollowUp: again: FlagTicket —checkFailed→ Report
  Note over FollowUp: again: FlagTicket —failed→ Report
```
