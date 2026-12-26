%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Intake
  Triage->>Triage_agent: InterpretRequest (clarification, request)
  Triage_agent-->>Triage: InterpretRequest_rounds, itemRef, question, targetRole
  Triage->>Triage_agent: ListAttention (labelMapping, tracker, trackerConfig)
  Triage_agent-->>Triage: ListAttention_rounds, prsInScope, result, waiting
  Triage->>Triage_agent: ReadItem (item.md, itemRef, labelMapping, tracker, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, conflicting, currentRole, itemAuthor, itemKind, question
  Triage->>Triage_agent: ListReady (labelMapping, tracker, trackerConfig)
  Triage_agent-->>Triage: ListReady_rounds, readyLines, result
  Triage->>Person: ClarifyRequest: asks clarify
  Person-->>Triage: answers clarify
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Note over Triage: again: ReadItem —itemNotFound→ ClarifyRequest
  Note over Triage: again: ClarifyRequest —clarified→ InterpretRequest
  Note over Triage: again: PickItem —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: Evaluation
  Triage->>Triage_agent: GatherContext (context.md, item.md, currentRole, itemAuthor, itemKind, itemRef, labelMapping, repository, tracker, trackerConfig)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, currentRole, implementedAt, proposedCategory, proposedReason, proposedRole, proposedWhy, reporterReplied, searched
  Triage->>Person: DirectTriage: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (context.md, item.md, verification.md, category, closeReason, directionNote, itemKind, itemRef, repository, role, tracker, trackerConfig)
  Triage_agent-->>Triage: verification.md, VerifyClaim_rounds, codePath, proposedReason, proposedRole, proposedWhy, verification
  Triage->>Triage_agent: GrillRequest (context.md, grilling.md, item.md, verification.md, answers, category, directionNote, itemKind, itemRef, questions, repository, role, verification)
  Triage_agent-->>Triage: grilling.md, GrillRequest_rounds, proposedReason, proposedRole, proposedWhy, questions
  Triage->>Person: ConfirmOutcome: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Person: AnswerQuestions: asks round
  Person-->>Triage: answers round
  Note over Triage: again: VerifyClaim —verified→ SettleOutcome
  Note over Triage: again: GrillRequest —shaped→ SettleOutcome
  Note over Triage: again: GrillRequest —reporterNeeded→ SettleOutcome
  Note over Triage: again: AnswerQuestions —answered→ GrillRequest
  Note over Triage: again: AnswerQuestions —grillingEnded→ SettleOutcome
  Triage->>Triage_agent: PlanOverride (item.md, plan.md, currentRole, itemKind, itemRef, labelMapping, targetRole)
  Triage_agent-->>Triage: plan.md, PlanOverride_rounds, plannedCategory, plannedReason
  Triage->>Person: ConfirmOverride: asks override
  Person-->>Triage: answers override
  Triage->>Triage_agent: WriteBrief (comment.md, item.md, briefGuide, category, codePath, directionNote, itemKind, itemRef, repository, role, verification)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds, humanReasons
  Triage->>Triage_agent: WriteTriageNotes (comment.md, item.md, category, directionNote, itemAuthor, itemKind, itemRef, verification)
  Triage_agent-->>Triage: comment.md, WriteTriageNotes_rounds
  Triage->>Triage_agent: WriteClosing (comment.md, item.md, scope-entry.md, category, closeReason, directionNote, itemKind, itemRef, repository, scopeGuide)
  Triage_agent-->>Triage: comment.md, scope-entry.md, WriteClosing_rounds, livesAt, scopePath
  Triage->>Triage_agent: WriteProgress (comment.md, item.md, category, directionNote, itemKind, itemRef, verification)
  Triage_agent-->>Triage: comment.md, WriteProgress_rounds
  Triage->>Triage_agent: ApplyOutcome (comment.md, scope-entry.md, category, codePath, itemKind, itemRef, labelMapping, repository, role, scopePath, tracker, trackerConfig, verification)
  Triage_agent-->>Triage: ApplyOutcome_rounds, closed, commentLink, entryPath, result, roleLabels
  Note over Triage: again: ConfirmOverride —overrideConfirmed→ RouteOutcome
  Note over Triage: again: WriteBrief —drafted→ ApplyOutcome
  Note over Triage: again: WriteTriageNotes —drafted→ ApplyOutcome
  Note over Triage: again: WriteClosing —drafted→ ApplyOutcome
  Note over Triage: again: WriteProgress —drafted→ ApplyOutcome
