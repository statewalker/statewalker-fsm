```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  actor role_maintainer as maintainer
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Select
  Triage->>role_maintainer: TellSetup: asks notice
  role_maintainer-->>Triage: answers notice
  Triage->>Triage_agent: Interpret (ask)
  Triage_agent-->>Triage: Interpret_rounds, instruction, listState, missing, namedState, number
  Triage->>Triage_agent: Resolve (includePullRequests, instruction, namedState, number, tracker)
  Triage_agent-->>Triage: Resolve_rounds, kind, missing, request, title
  Triage->>Triage_agent: ListRequests (includePullRequests, listState, roleLabels, tracker)
  Triage_agent-->>Triage: ListRequests_rounds, listed, listing
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: Resolve —notFound→ ListRequests
  Note over Triage: again: Pick —unlistedNamed→ Resolve
  Note over Triage: Evaluate
  Triage->>Triage_agent: ReadRoles (request, roleLabels, tracker)
  Triage_agent-->>Triage: ReadRoles_rounds, inspection
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Triage_agent: MarkNeedsTriage (request, roleLabels, tracker)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, currentState, labelsNow
  Triage->>Triage_agent: GatherContext (glossaryFile, inspection, outOfScopeDir, repository, request, tracker)
  Triage_agent-->>Triage: GatherContext_rounds, established, implementedAt, openQuestions, priorRejections, reasoning, recommendation, searched, summary
  Triage->>Person: CompleteDirection: asks completion
  Person-->>Triage: answers completion
  Triage->>Person: FlagTransition: asks transition
  Person-->>Triage: answers transition
  Triage->>Person: Recommend: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (category, repository, request, summary, tracker)
  Triage_agent-->>Triage: VerifyClaim_rounds, verification
  Triage->>Triage_agent: AskRound (answers, established, glossaryFile, openQuestions, repository, request, roundQuestions, stopGrilling, summary, targetState, tracker, verification)
  Triage_agent-->>Triage: AskRound_rounds, established, openQuestions, roundQuestions
  Triage->>Person: ReportVerification: asks report
  Person-->>Triage: answers report
  Triage->>Person: ReviewGrilled: asks review
  Person-->>Triage: answers review
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Note over Triage: again: ResolveConflict —resolved→ RouteRoles
  Note over Triage: again: MarkNeedsTriage —marked→ GatherContext
  Note over Triage: again: CompleteDirection —completed→ SettleDirection
  Note over Triage: again: FlagTransition —proceed→ SettleDirection
  Note over Triage: again: FlagTransition —toTriage→ MarkNeedsTriage
  Note over Triage: again: FlagTransition —toGather→ GatherContext
  Note over Triage: again: FlagTransition —redirect→ Recommend
  Note over Triage: again: NextStep —ready→ SettleDirection
  Note over Triage: again: ReportVerification —reported→ NextStep
  Note over Triage: again: ReviewGrilled —reviewed→ SettleDirection
  Note over Triage: again: AnswerRound —stopped→ ReviewGrilled
  Note over Triage: again: AnswerRound —answered→ AskRound
  Note over Triage: Apply
  Triage->>Person: AskBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Triage_agent: Draft (agentBriefGuide, changeNote, comment, disclaimer, entry, outOfScopeDir, outOfScopeGuide, outcome, recordRejection, repository, request, roleLabels, tracker, wantedLabels, wantsBrief)
  Triage_agent-->>Triage: Draft_rounds, comment, entry, entryPath, removedLabels
  Triage->>Person: Confirm: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: RecordRejection (entry, entryPath, outOfScopeGuide, repository)
  Triage_agent-->>Triage: RecordRejection_rounds, recordedPath
  Triage->>Triage_agent: Act (comment, outcome, removedLabels, request, roleLabels, tracker, wantedLabels)
  Triage_agent-->>Triage: Act_rounds, closed, commentUrl, labels
  Note over Triage: again: AskBrief —briefWanted→ Draft
  Note over Triage: again: AskBrief —briefSkipped→ Draft
  Note over Triage: again: Confirm —changed→ Draft
  Note over Triage: again: RecordRejection —recorded→ Act
```
