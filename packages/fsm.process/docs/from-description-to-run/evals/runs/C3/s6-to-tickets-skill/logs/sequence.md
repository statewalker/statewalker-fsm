%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  Note over ToTickets: Gather
  ToTickets->>ToTickets_agent: GatherContext (work.md, codebase, context, reference, tracker)
  ToTickets_agent-->>ToTickets: work.md, GatherContext_rounds, parentIssue, problem
  ToTickets->>Person: AskSource: asks source
  Person-->>ToTickets: answers source
  Note over ToTickets: again: AskSource —sourceGiven→ GatherContext
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: DraftTickets (work.md, explored, feedback, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, tickets
  ToTickets->>ToTickets_agent: ExploreCodebase (codebase.md, work.md, codebase)
  ToTickets_agent-->>ToTickets: codebase.md, ExploreCodebase_rounds
  ToTickets->>Person: QuizUser: asks quiz
  Person-->>ToTickets: answers quiz
  Note over ToTickets: again: ExploreCodebase —codeExplored→ DraftTickets
  Note over ToTickets: again: QuizUser —changesRequested→ DraftTickets
  ToTickets->>ToTickets_agent: PublishLocal (published.json, codebase, tickets)
  ToTickets_agent-->>ToTickets: published.json, PublishLocal_rounds, stopped
  ToTickets->>ToTickets_agent: PublishIssues (published.json, codebase, labelInstruction, labels, parentIssue, tickets, tracker)
  ToTickets_agent-->>ToTickets: published.json, PublishIssues_rounds, stopped
  Note over ToTickets: again: PublishLocal —checkFailed→ TellUnpublished
  Note over ToTickets: again: PublishLocal —failed→ TellUnpublished
  Note over ToTickets: again: PublishLocal —timedOut→ TellUnpublished
  Note over ToTickets: again: PublishIssues —publishingStopped→ TellUnpublished
  Note over ToTickets: again: PublishIssues —checkFailed→ TellUnpublished
  Note over ToTickets: again: PublishIssues —failed→ TellUnpublished
  Note over ToTickets: again: PublishIssues —timedOut→ TellUnpublished
