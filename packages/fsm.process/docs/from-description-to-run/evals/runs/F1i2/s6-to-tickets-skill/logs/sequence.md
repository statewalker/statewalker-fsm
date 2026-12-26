```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: GatherContext (gathered.md, codebase, conversation, reference, suppliedSource, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: gathered.md, GatherContext_rounds, featureSlug, sourceIssue, sourceProblem
  ToTickets->>role_user: TellSetup: asks tellSetup
  role_user-->>ToTickets: answers tellSetup
  ToTickets->>ToTickets_agent: DraftTickets (gathered.md, codebase, feedback, tickets)
  ToTickets_agent-->>ToTickets: DraftTickets_rounds, tickets
  ToTickets->>role_user: AskSource: asks askSource
  role_user-->>ToTickets: answers askSource
  ToTickets->>role_user: QuizUser: asks quizUser
  role_user-->>ToTickets: answers quizUser
  ToTickets->>ToTickets_agent: CreateIssue (codebase, current, label, publishedTickets, sourceIssue, tracker)
  ToTickets_agent-->>ToTickets: CreateIssue_rounds, appliedLabel, linkedBlockers, linkedParent, publishedTickets, reference
  Note over ToTickets: again: GatherContext —labelsAbsent→ TellSetup
  Note over ToTickets: again: AskSource —supplied→ GatherContext
  Note over ToTickets: again: QuizUser —revisionAsked→ DraftTickets
  Note over ToTickets: again: WriteFile —written→ PickNext
  Note over ToTickets: again: CreateIssue —created→ PickNext
```
