%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  ToTickets->>ToTickets_agent: GatherContext (context.md, conversation, reference, repository, tracker)
  ToTickets_agent-->>ToTickets: context.md, GatherContext_rounds, sourceIssue, unavailableReason
  ToTickets->>Person: TellSetup: asks notice
  Person-->>ToTickets: answers notice
  ToTickets->>ToTickets_agent: DraftSlices (context.md, codebaseNotes, feedback, repository, tickets)
  ToTickets_agent-->>ToTickets: DraftSlices_rounds, featureSlug, tickets
  ToTickets->>ToTickets_agent: ExploreCodebase (codebase.md, context.md, repository)
  ToTickets_agent-->>ToTickets: codebase.md, ExploreCodebase_rounds
  ToTickets->>Person: QuizUser: asks quiz
  Person-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: WriteLocalTickets (featureSlug, publication, repository, tickets)
  ToTickets_agent-->>ToTickets: WriteLocalTickets_rounds, confirmedPublication, confirmedReason, publication, stopReason
  ToTickets->>ToTickets_agent: PublishIssues (labelInstruction, publication, repository, sourceIssue, tickets, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, confirmedPublication, confirmedReason, publication, stopReason
  ToTickets->>Person: TellIncomplete: asks notice
  Person-->>ToTickets: answers notice
  ToTickets->>ToTickets_agent: TakeStock (featureSlug, labelInstruction, publication, repository, sourceIssue, tickets, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: TakeStock_rounds, confirmedPublication, found, publication, stock
  Note over ToTickets: again: ExploreCodebase —explored→ DraftSlices
  Note over ToTickets: again: QuizUser —changesAsked→ DraftSlices
  Note over ToTickets: again: WriteLocalTickets —failed→ TakeStock
  Note over ToTickets: again: WriteLocalTickets —timedOut→ TakeStock
  Note over ToTickets: again: PublishIssues —publishingStopped→ TellIncomplete
  Note over ToTickets: again: PublishIssues —recordUnusable→ TakeStock
  Note over ToTickets: again: PublishIssues —failed→ TakeStock
  Note over ToTickets: again: PublishIssues —timedOut→ TakeStock
  Note over ToTickets: again: TakeStock —foundIncomplete→ TellIncomplete
  Note over ToTickets: again: TakeStock —recordUnusable→ TellIncomplete
  Note over ToTickets: again: TakeStock —failed→ TellIncomplete
  Note over ToTickets: again: TakeStock —timedOut→ TellIncomplete
