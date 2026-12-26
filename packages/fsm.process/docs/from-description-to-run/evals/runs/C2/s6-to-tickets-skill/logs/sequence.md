%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  ToTickets->>ToTickets_agent: GatherContext (source.md, conversation, reference, tracker)
  ToTickets_agent-->>ToTickets: source.md, GatherContext_rounds, sourceIssue, sourceKind, sourceProblem, sourceText
  ToTickets->>Person: AskForSource: asks source
  Person-->>ToTickets: answers source
  ToTickets->>ToTickets_agent: ExploreCodebase (codebase, sourceText)
  ToTickets_agent-->>ToTickets: ExploreCodebase_rounds, codebaseNotes
  ToTickets->>ToTickets_agent: DraftTickets (codebaseNotes, featureSlug, quizComments, sourceText, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, featureSlug, tickets
  ToTickets->>Person: QuizUser: asks quiz
  Person-->>ToTickets: answers quiz
  ToTickets->>ToTickets_agent: PublishToTracker (labelInstruction, labelVocabulary, sourceIssue, tickets, tracker)
  ToTickets_agent-->>ToTickets: PublishToTracker_rounds, createdIssues, edges, notAttempted, publishedTickets, refusedTicket
  Note over ToTickets: again: AskForSource —sourceGiven→ GatherContext
  Note over ToTickets: again: ExploreCodebase —explored→ DraftTickets
  Note over ToTickets: again: QuizUser —sentBack→ DraftTickets
  Note over ToTickets: again: PublishToTracker —issuesPublished→ ListPublished
