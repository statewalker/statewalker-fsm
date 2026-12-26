%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Request
  Triage->>Triage_agent: InterpretRequest (clarification, request)
  Triage_agent-->>Triage: InterpretRequest_rounds, itemRef, query, question, target
  Triage->>Triage_agent: ListItems (query)
  Triage_agent-->>Triage: ListItems_rounds, items, prsInScope
  Triage->>Triage_agent: ReadItem (item.md, itemRef)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, currentRole, item, question
  Triage->>Person: ClarifyRequest: asks clarify
  Person-->>Triage: answers clarify
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Note over Triage: again: ReadItem —itemNotFound→ ClarifyRequest
  Note over Triage: again: ClarifyRequest —clarified→ InterpretRequest
  Note over Triage: again: PickItem —picked→ ReadItem
  Triage->>Person: TellSetup: asks setup
  Person-->>Triage: answers setup
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Person: ConfirmMove: asks move
  Person-->>Triage: answers move
  Triage->>Triage_agent: MarkInTriage (currentRole, item)
  Triage_agent-->>Triage: MarkInTriage_rounds, currentRole, markedLabels
  Note over Triage: Evaluate
  Triage->>Triage_agent: GatherContext (context.md, item.md, item, outOfScopeGuide)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, implementedAt, searched
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, currentRole, implementedAt, item)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, proposal
  Triage->>Person: GiveDirection: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (context.md, item.md, verification.md, direction, item, proposal)
  Triage_agent-->>Triage: verification.md, VerifyClaim_rounds, codePath, grillAdvice, proposal, verdict
  Triage->>Person: DecideOutcome: asks decide
  Person-->>Triage: answers decide
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Triage_agent: AskRound (context.md, grilling.md, item.md, verification.md, answers, direction, grillAdvice, item, proposal, questions)
  Triage_agent-->>Triage: grilling.md, AskRound_rounds, grillAdvice, proposal, questions
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Note over Triage: again: DecideOutcome —verifyAsked→ VerifyClaim
  Note over Triage: again: DecideOutcome —outcomeChosen→ CheckTransition
  Note over Triage: again: ConfirmUnusual —notConfirmed→ DecideOutcome
  Note over Triage: again: AskRound —shaped→ DecideOutcome
  Note over Triage: again: AnswerRound —answered→ AskRound
  Note over Triage: again: AnswerRound —grillingStopped→ DecideOutcome
  Triage->>Triage_agent: WriteComment (comment.md, item.md, out-of-scope.md, agentBriefGuide, category, item, note, outOfScopeGuide, stateRole, wontfixReason)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, WriteComment_rounds, implementedIn, notDelegable, outOfScopePath
  Triage->>Triage_agent: ApplyRole (category, item, stateRole)
  Triage_agent-->>Triage: ApplyRole_rounds, roleLabels
  Triage->>Triage_agent: ApplyOutcome (category, item, outOfScopePath, stateRole)
  Triage_agent-->>Triage: ApplyOutcome_rounds, closed, commentUrl, labelsNow, savedOutOfScope
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: again: MarkInTriage —marked→ Evaluate
  Note over Triage: again: Evaluate —usual→ WriteComment
  Note over Triage: again: Evaluate —confirmed→ WriteComment
  Note over Triage: again: WriteComment —nothingToAdd→ ApplyRole
