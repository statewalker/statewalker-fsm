```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  actor Person
  participant ToTickets_agent as ToTickets agent
  ToTickets->>Person: TellSetup: asks notice
  Person-->>ToTickets: answers notice
  ToTickets->>ToTickets_agent: Gather (source-context.md, conversation, pasted, tracker, workingReference)
  ToTickets_agent-->>ToTickets: source-context.md, Gather_rounds, problem, sourceIssue
  ToTickets->>ToTickets_agent: Explore (exploration.md, source-context.md, codebase)
  ToTickets_agent-->>ToTickets: exploration.md, Explore_rounds
  ToTickets->>Person: AskSource: asks source
  Person-->>ToTickets: answers source
  ToTickets->>ToTickets_agent: Draft (breakdown.md, exploration.md, source-context.md, feedback)
  ToTickets_agent-->>ToTickets: breakdown.md, Draft_rounds, featureSlug, tickets
  ToTickets->>Person: Quiz: asks breakdown
  Person-->>ToTickets: answers breakdown
  ToTickets->>ToTickets_agent: WriteFiles (codebase, featureSlug, localTicketsRoot, readyLabel, tickets)
  ToTickets_agent-->>ToTickets: WriteFiles_rounds, localFiles
  ToTickets->>ToTickets_agent: PublishIssue (issues, readyLabel, sourceIssue, tickets, tracker, triageLabels)
  ToTickets_agent-->>ToTickets: PublishIssue_rounds, issue, issues
  Note over ToTickets: again: AskSource —provided→ Gather
  Note over ToTickets: again: Quiz —changesRequested→ Draft
```
