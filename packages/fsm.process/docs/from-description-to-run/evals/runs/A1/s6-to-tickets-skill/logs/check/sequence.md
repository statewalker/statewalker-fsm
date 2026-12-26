```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor Person
  ToTickets->>ToTickets_agent: Fetch (reference.md, project, reference, repo, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: reference.md, Fetch_rounds, sourceIssue, status
  ToTickets->>ToTickets_agent: Explore (codebase.md, conversation, repo)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>ToTickets_agent: Draft (conversation, feedback, repo, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, tickets
  ToTickets->>Person: Quiz: asks breakdown
  Person-->>ToTickets: answers breakdown
  ToTickets->>ToTickets_agent: Publish (applyLabel, nativeBlocking, project, readyLabel, sourceIssue, tickets, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: Publish_rounds, published
  Note over ToTickets: again: Fetch —fetched→ CheckExplored
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Explore —checkFailed→ Draft
  Note over ToTickets: again: Explore —failed→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```
