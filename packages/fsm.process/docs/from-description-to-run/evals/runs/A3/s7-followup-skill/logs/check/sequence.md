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
  actor role_human as human
  participant Release as Release
  participant Release_agent as Release agent
  Followup->>Followup_agent: Collect
  Followup_agent-->>Followup: Collect_rounds, lanes, named, queue, released, reports, rootRef, setAside, wayfinder
  Followup->>Followup_agent: Prepare (checkouts, lanes)
  Followup_agent-->>Followup: Prepare_rounds, lanes, prepared, repos
  Note over Followup: Handoff
  Followup->>Followup_agent: Checkpoint (progress.md, rootRef)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpointUrl
  Followup->>Followup_agent: WriteNote (handoff.md, progress.md, waiting.md, filed, released, reports, rootRef)
  Followup_agent-->>Followup: handoff.md, WriteNote_rounds, noteReason
  Followup->>Followup_agent: CommitNote (handoff.md, rootCheckout, rootRef)
  Followup_agent-->>Followup: CommitNote_rounds, noteLink
  Followup->>Followup_agent: Flag (waiting.md, rootRef, wayfinder)
  Followup_agent-->>Followup: Flag_rounds, flag
  Note over Followup: again: Checkpoint —checkFailed→ Report
  Note over Followup: again: Checkpoint —failed→ Report
  Note over Followup: again: WriteNote —checkFailed→ HumanNeeded
  Note over Followup: again: WriteNote —failed→ HumanNeeded
  Note over Followup: again: CommitNote —noteLinked→ HumanNeeded
  Note over Followup: again: CommitNote —checkFailed→ HumanNeeded
  Note over Followup: again: CommitNote —failed→ HumanNeeded
  Note over Followup: again: HumanNeeded —nothingWaits→ Report
  Note over Followup: again: Flag —flagged→ Report
  Note over Followup: again: Flag —checkFailed→ Report
  Note over Followup: again: Flag —failed→ Report
  Followup->>Followup_agent: Brief (lane-brief.md, laneBriefTemplate)
  Followup_agent-->>Followup: lane-brief.md, Brief_rounds
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (id, repo, checkout, branch, issues, deferredBugs, laneBrief, docs, reviewerBrief, batchSize, maxPasses)
      Lane->>Lane_agent: Work (current, handled, problems, remaining)
      Lane_agent-->>Lane: Work_rounds, checksGreen, foundProblems, handback, handled, headSha, problems, pull, remaining, risk, stop, tests, workSteps, worked
      Lane->>Shared: Hand writes lanes/*.json
      loop each item of [vars.handback]
        Lane->>+Gate: Gate spawns Gate (id, repo, pull, headSha, ticket, title, risk, checkout, docs, reviewerBrief, heldPublishes, maxPasses)
          Gate->>Gate_agent: Review (fixedSha, judged, passes, problems, records, reviewedSha)
          Gate_agent-->>Gate: Review_rounds, attempts, findings, judged, outOfScope, passes, problems, productionPath, reviewedSha
          Gate->>Gate_agent: Judge (findings, passes, productionPath, records, reviewedSha)
          Gate_agent-->>Gate: Judge_rounds, evidenceAsk, gateLine, humanSteps, judged, mustReverify, records, reviewedSha, verdict
          Gate->>Gate_agent: LeaveOpen (blocker, humanSteps, judged)
          Gate_agent-->>Gate: LeaveOpen_rounds, steps, verdict
          Gate->>Shared: Settle writes gates/*.json
          Gate->>Gate_agent: Fix (judged, mustReverify, reviewedSha)
          Gate_agent-->>Gate: Fix_rounds, blocker, fixChecksGreen, fixedSha, verdict
          Note over Gate: again: Review —failed→ LeaveOpen
          Note over Gate: again: Judge —needsEvidence→ Review
          Note over Gate: again: Judge —criticalRemains→ LeaveOpen
          Note over Gate: again: Judge —criticalFound→ Fix
          Note over Gate: again: Judge —waitingOnHuman→ LeaveOpen
          Note over Gate: again: Judge —checkFailed→ LeaveOpen
          Note over Gate: again: Judge —failed→ LeaveOpen
          Note over Gate: again: LeaveOpen —commented→ Settle
          Note over Gate: again: Fix —criticalFixed→ Review
          Note over Gate: again: Fix —fixed→ Settle
          Note over Gate: again: Fix —cannotFix→ LeaveOpen
          Note over Gate: again: Fix —checkFailed→ LeaveOpen
          Note over Gate: again: Fix —failed→ LeaveOpen
        Gate-->>-Lane: checkFailed | failed | cleared | leftOpen (Gate joins)
      end
      Shared-->>Lane: Verdict reads gates/*.json
      Lane->>Lane_agent: Merge (gate.json, current, handback, handled, remaining)
      Lane_agent-->>Lane: Merge_rounds, handled, mergeCommit, mergedPull, refusal, remaining
      Note over Lane: again: Work —needsHuman→ Next
      Note over Lane: again: Work —checkFailed→ Hand
      Note over Lane: again: Work —failed→ Hand
      Note over Lane: again: Gate —leftOpen→ Verdict
      Note over Lane: again: Gate —childFailed→ Hand
      Note over Lane: again: Verdict —pullLeftOpen→ Hand
      Note over Lane: again: Merge —merged→ Next
      Note over Lane: again: Merge —mergeRefused→ Hand
      Note over Lane: again: Merge —checkFailed→ Hand
      Note over Lane: again: Merge —failed→ Hand
    Lane-->>-Followup: blocked | finished (Lanes joins)
  end
  Shared-->>Followup: Gather reads lanes/*.json
  Followup->>role_human: AskBranch: asks branch
  role_human-->>Followup: answers branch
  loop each item of vars.releases.filter(r, r.id == vars.releases[0].id)
    Followup->>+Release: ReleaseRepo spawns Release (id, repo, checkout, mechanics, heldPublishes, docs, reviewerBrief, maxPasses)
      Release->>Release_agent: VersionPull
      Release_agent-->>Release: VersionPull_rounds, cause, checksGreen, handback, headSha, packages, pull, result
      loop each item of [vars.handback]
        Release->>+Gate: GateVersion spawns Gate (id, repo, pull, headSha, ticket, title, risk, checkout, docs, reviewerBrief, heldPublishes, maxPasses)
          Gate->>Gate_agent: Review (fixedSha, judged, passes, problems, records, reviewedSha)
          Gate_agent-->>Gate: Review_rounds, attempts, findings, judged, outOfScope, passes, problems, productionPath, reviewedSha
          Gate->>Gate_agent: Judge (findings, passes, productionPath, records, reviewedSha)
          Gate_agent-->>Gate: Judge_rounds, evidenceAsk, gateLine, humanSteps, judged, mustReverify, records, reviewedSha, verdict
          Gate->>Gate_agent: LeaveOpen (blocker, humanSteps, judged)
          Gate_agent-->>Gate: LeaveOpen_rounds, steps, verdict
          Gate->>Shared: Settle writes gates/*.json
          Gate->>Gate_agent: Fix (judged, mustReverify, reviewedSha)
          Gate_agent-->>Gate: Fix_rounds, blocker, fixChecksGreen, fixedSha, verdict
          Note over Gate: again: Review —failed→ LeaveOpen
          Note over Gate: again: Judge —needsEvidence→ Review
          Note over Gate: again: Judge —criticalRemains→ LeaveOpen
          Note over Gate: again: Judge —criticalFound→ Fix
          Note over Gate: again: Judge —waitingOnHuman→ LeaveOpen
          Note over Gate: again: Judge —checkFailed→ LeaveOpen
          Note over Gate: again: Judge —failed→ LeaveOpen
          Note over Gate: again: LeaveOpen —commented→ Settle
          Note over Gate: again: Fix —criticalFixed→ Review
          Note over Gate: again: Fix —fixed→ Settle
          Note over Gate: again: Fix —cannotFix→ LeaveOpen
          Note over Gate: again: Fix —checkFailed→ LeaveOpen
          Note over Gate: again: Fix —failed→ LeaveOpen
        Gate-->>-Release: checkFailed | failed | cleared | leftOpen (GateVersion joins)
      end
      Release->>Shared: Settle writes releases/*.json
      Shared-->>Release: Verdict reads gates/*.json
      Release->>Release_agent: TellHuman (cause, detail, handback, packages)
      Release_agent-->>Release: TellHuman_rounds, result, steps
      Release->>Release_agent: MergeVersion (gate.json, handback, packages)
      Release_agent-->>Release: MergeVersion_rounds, cause, detail, mergeCommit, packages
      Release->>Release_agent: AwaitPublish (mergeCommit, packages)
      Release_agent-->>Release: AwaitPublish_rounds, cause, detail, result, served
      Note over Release: again: VersionPull —checkFailed→ Settle
      Note over Release: again: VersionPull —failed→ Settle
      Note over Release: again: GateVersion —leftOpen→ Verdict
      Note over Release: again: GateVersion —childFailed→ Settle
      Note over Release: again: Verdict —pullLeftOpen→ Settle
      Note over Release: again: TellHuman —commented→ Settle
      Note over Release: again: TellHuman —checkFailed→ Settle
      Note over Release: again: TellHuman —failed→ Settle
      Note over Release: again: MergeVersion —mergeRefused→ TellHuman
      Note over Release: again: MergeVersion —checkFailed→ TellHuman
      Note over Release: again: MergeVersion —failed→ TellHuman
      Note over Release: again: AwaitPublish —served→ Settle
      Note over Release: again: AwaitPublish —noTrustedPublisher→ TellHuman
      Note over Release: again: AwaitPublish —publishFailed→ TellHuman
      Note over Release: again: AwaitPublish —checkFailed→ TellHuman
      Note over Release: again: AwaitPublish —failed→ TellHuman
    Release-->>-Followup: released | nothingToRelease | waitingOnHuman (ReleaseRepo joins)
  end
  Shared-->>Followup: RecordRelease reads releases/*.json
  Followup->>Followup_agent: FileProblems (released, reports)
  Followup_agent-->>Followup: FileProblems_rounds, filed
  Note over Followup: again: Dispatch —nextBatch→ Lanes
  Note over Followup: again: AskBranch —branchNamed→ Dispatch
  Note over Followup: again: AskBranch —noBranch→ Dispatch
  Note over Followup: again: Problems —noProblems→ Handoff
  Note over Followup: again: RecordRelease —nextRelease→ ReleaseRepo
  Note over Followup: again: RecordRelease —allReleased→ Problems
  Note over Followup: again: FileProblems —problemsFiled→ Handoff
  Note over Followup: again: FileProblems —checkFailed→ Handoff
  Note over Followup: again: FileProblems —failed→ Handoff
```
