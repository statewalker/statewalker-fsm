```mermaid
%% Followup
sequenceDiagram
  participant Followup as Followup
  participant Followup_agent as Followup agent
  participant Lane as Lane
  participant Lane_agent as Lane agent
  participant Shared as Run's shared data
  actor role_human as human
  Followup->>Followup_agent: Collect (request)
  Followup_agent-->>Followup: collection.md, Collect_rounds, lanes, rootTicket, setAside, wayfinder
  Followup->>Followup_agent: Prepare (checkouts, lanes)
  Followup_agent-->>Followup: Prepare_rounds, repos
  Followup->>Followup_agent: Brief (lane-brief.md, branch, lanes, repos)
  Followup_agent-->>Followup: lane-brief.md, Brief_rounds, notes
  Followup->>Followup_agent: Claim (branch, lanes, setAside)
  Followup_agent-->>Followup: Claim_rounds, claims, lanes, setAside
  loop each item of vars.lanes
    Followup->>+Lane: Lanes spawns Lane (id, repo, checkout, issues, notes, deferredBugs, releaseMechanics, brief, branch, workspace, skillFolder, maxPasses)
      Lane->>Lane_agent: Fix (brief, currentBranch, deferredBugs, item, merged, notes, previous, problems, waiting)
      Lane_agent-->>Lane: Fix_rounds, found, handback, humanReason, problems, testsFirst
      Lane->>Lane_agent: OpenVersion (brief, item, merged, releaseMechanics, waiting)
      Lane_agent-->>Lane: OpenVersion_rounds, handback, humanReason, versionInfo
      Lane->>Shared: Finish writes lanes/*.json
      Note over Lane: Gate
      Lane->>Lane_agent: Review (handback, item, notes, passes, problems, records, review, skillFolder)
      Lane_agent-->>Lane: Review_rounds, found, passes, problems, review
      Lane->>Lane_agent: Judge (record.md, handback, item, passes, records, review)
      Lane_agent-->>Lane: record.md, Judge_rounds, afterRepair, records, verdict
      Lane->>Lane_agent: Repair (brief, fixed, handback, item, problems, review, verdict)
      Lane_agent-->>Lane: Repair_rounds, fixed, found, handback, humanReason, problems, repairs
      Note over Lane: again: Judge —reverify→ Repair
      Note over Lane: again: Judge —reproduce→ Review
      Note over Lane: again: AfterRepair —reverify→ Review
      Lane->>Lane_agent: Park (currentBranch, handback, item, waiting)
      Lane_agent-->>Lane: Park_rounds, parked, waiting
      Lane->>Lane_agent: Merge (record.md, handback, item, merged)
      Lane_agent-->>Lane: Merge_rounds, humanReason, merge, merged, previous
      Lane->>role_human: AskBranch: asks branchName
      role_human-->>Lane: answers branchName
      Note over Lane: again: Fix —checkFailed→ Park
      Note over Lane: again: Fix —failed→ Park
      Note over Lane: again: OpenVersion —handedBack→ Gate
      Note over Lane: again: OpenVersion —noVersion→ Finish
      Note over Lane: again: OpenVersion —needsHuman→ Park
      Note over Lane: again: OpenVersion —checkFailed→ Park
      Note over Lane: again: OpenVersion —failed→ Park
      Note over Lane: again: Gate —needsHuman→ Park
      Note over Lane: again: Gate —checkFailed→ Park
      Note over Lane: again: Gate —failed→ Park
      Note over Lane: again: Park —checkFailed→ Blocked
      Note over Lane: again: Park —failed→ Blocked
      Note over Lane: again: Passed —versionReady→ Finish
      Note over Lane: again: Blocked —versionLeft→ Finish
      Note over Lane: again: Blocked —goOn→ Pick
      Note over Lane: again: Merge —merged→ Pick
      Note over Lane: again: Merge —needsHuman→ Park
      Note over Lane: again: Merge —checkFailed→ Park
      Note over Lane: again: Merge —failed→ Park
      Note over Lane: again: AskBranch —named→ Pick
      Note over Lane: again: AskBranch —withheld→ Pick
    Lane-->>-Followup: laneDone (Lanes joins)
  end
  Shared-->>Followup: Gather reads lanes/*.json
  Note over Followup: Release
  Followup->>Followup_agent: PostWaiting (hold, release, unpublished, waiting)
  Followup_agent-->>Followup: PostWaiting_rounds, posted, unpublished, waiting
  Followup->>Followup_agent: MergeVersion (hold, release)
  Followup_agent-->>Followup: MergeVersion_rounds, hold, humanReason, versionMerge
  Followup->>Followup_agent: ConfirmPublish (hold, problems, release, released, versionMerge)
  Followup_agent-->>Followup: ConfirmPublish_rounds, found, hold, problems, publish, released
  Note over Followup: again: PickRelease —firstPublish→ PostWaiting
  Note over Followup: again: PostWaiting —posted→ PickRelease
  Note over Followup: again: PostWaiting —failed→ RecordHold
  Note over Followup: again: MergeVersion —needsHuman→ PostWaiting
  Note over Followup: again: MergeVersion —checkFailed→ PostWaiting
  Note over Followup: again: MergeVersion —failed→ PostWaiting
  Note over Followup: again: RecordHold —recorded→ PickRelease
  Note over Followup: again: ConfirmPublish —served→ PickRelease
  Note over Followup: again: ConfirmPublish —trustMissing→ PostWaiting
  Note over Followup: again: ConfirmPublish —notServed→ PostWaiting
  Note over Followup: again: ConfirmPublish —checkFailed→ PostWaiting
  Note over Followup: again: ConfirmPublish —failed→ PostWaiting
  Followup->>Followup_agent: FileProblems (problems)
  Followup_agent-->>Followup: FileProblems_rounds, filed
  Followup->>Followup_agent: Checkpoint (progress.md, filed, fixed, rootTicket, waiting)
  Followup_agent-->>Followup: Checkpoint_rounds, checkpoint
  Followup->>Followup_agent: CloseRoot (branch, checkpoint, rootTicket, waiting, wayfinder)
  Followup_agent-->>Followup: CloseRoot_rounds, closing
  Note over Followup: again: Lanes —childFailed→ Gather
  Note over Followup: again: FileProblems —filed→ ComposeProgress
  Note over Followup: again: FileProblems —checkFailed→ ComposeProgress
  Note over Followup: again: FileProblems —failed→ ComposeProgress
  Note over Followup: again: Checkpoint —checkFailed→ Report
  Note over Followup: again: Checkpoint —failed→ Report
  Note over Followup: again: ComposeNote —composed→ CloseRoot
  Note over Followup: again: CloseRoot —handedOff→ Report
  Note over Followup: again: CloseRoot —checkFailed→ Report
  Note over Followup: again: CloseRoot —failed→ Report
```
