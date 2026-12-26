%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: InterpretRequest (request)
  Triage_agent-->>Triage: InterpretRequest_rounds, intent, itemRef, question, targetState, unclear
  Triage->>Person: TellSetup: asks setup
  Person-->>Triage: answers setup
  Triage->>Triage_agent: ListAttention (tracker, trackerConfig)
  Triage_agent-->>Triage: ListAttention_rounds, attention
  Triage->>Triage_agent: ListReady (tracker, trackerConfig)
  Triage_agent-->>Triage: ListReady_rounds, readyItems
  Triage->>Triage_agent: ReadItem (item.md, itemRef, tracker, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, fromState, item, unclear
  Triage->>Person: ClarifyRequest: asks clarify
  Person-->>Triage: answers clarify
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ShowNothing: asks nothing
  Person-->>Triage: answers nothing
  Triage->>Person: ShowReady: asks ready
  Person-->>Triage: answers ready
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Person: ConfirmOverride: asks override
  Person-->>Triage: answers override
  Note over Triage: Evaluate
  Triage->>Triage_agent: ExploreCodebase (context.md, item.md, item, repo)
  Triage_agent-->>Triage: context.md, ExploreCodebase_rounds, redundancy
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, fromState, item, redundancy)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendation
  Triage->>Person: GiveDirection: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (context.md, item.md, verification.md, category, direction, item, recommendation, repo)
  Triage_agent-->>Triage: verification.md, VerifyClaim_rounds, codePath, recommendation
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, answers, direction, item, recommendation, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, questions, recommendation
  Triage->>Person: ChooseOutcome: asks outcome
  Person-->>Triage: answers outcome
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Note over Triage: again: VerifyClaim —notApplicable→ Grill
  Note over Triage: again: VerifyClaim —insufficientDetail→ ChooseOutcome
  Note over Triage: again: Grill —shaped→ ChooseOutcome
  Note over Triage: again: ChooseOutcome —outcomeChosen→ CheckTransition
  Note over Triage: again: ConfirmUnusual —flagDeclined→ ChooseOutcome
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —grillingStopped→ ChooseOutcome
  Note over Triage: Apply
  Triage->>Triage_agent: WriteAgentBrief (comment.md, findings.md, item.md, agentBriefGuide, item, outcome, repo)
  Triage_agent-->>Triage: comment.md, WriteAgentBrief_rounds
  Triage->>Triage_agent: ApplyOutcome (comment.md, item, outOfScopeEntry, outOfScopePath, outcome, repo, tracker, trackerConfig)
  Triage_agent-->>Triage: ApplyOutcome_rounds, applied
  Triage->>Triage_agent: WriteHumanBrief (comment.md, findings.md, item.md, agentBriefGuide, item, outcome, repo)
  Triage_agent-->>Triage: comment.md, WriteHumanBrief_rounds
  Triage->>Triage_agent: WriteTriageNotes (comment.md, findings.md, item.md, item, outcome)
  Triage_agent-->>Triage: comment.md, WriteTriageNotes_rounds
  Triage->>Triage_agent: WriteClosingComment (comment.md, findings.md, item.md, item, outOfScopeGuide, outcome, repo)
  Triage_agent-->>Triage: comment.md, WriteClosingComment_rounds, location, outOfScopeEntry, outOfScopePath
  Triage->>Triage_agent: WriteProgressNote (comment.md, findings.md, item.md, item, outcome)
  Triage_agent-->>Triage: comment.md, WriteProgressNote_rounds
  Note over Triage: again: WriteAgentBrief —agentBriefWritten→ ApplyOutcome
  Note over Triage: again: WriteHumanBrief —humanBriefWritten→ ApplyOutcome
  Note over Triage: again: WriteTriageNotes —notesWritten→ ApplyOutcome
  Note over Triage: again: WriteClosingComment —closingWritten→ ApplyOutcome
  Note over Triage: again: WriteProgressNote —progressWritten→ ApplyOutcome
  Note over Triage: again: WriteProgressNote —noProgress→ ApplyOutcome
  Note over Triage: again: InterpretRequest —itemNamed→ ReadItem
  Note over Triage: again: ReadItem —notFound→ ClarifyRequest
  Note over Triage: again: ClarifyRequest —clarified→ InterpretRequest
  Note over Triage: again: PickItem —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: again: Evaluate —outcomeSettled→ Apply
