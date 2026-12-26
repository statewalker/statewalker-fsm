```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Fetch (source-not-found.md, source.md, codebase, reference, tracker, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: source-not-found.md, source.md, Fetch_rounds, sourceIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, codebase, request)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (feedback, request, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, tickets
  ToTickets->>role_user: Quiz: asks breakdown
  role_user-->>ToTickets: answers breakdown
  Note over ToTickets: again: Quiz —changesAsked→ Draft
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteFiles spawns TicketFile (feature, file, heading, delivers, snippet, blockers, status, criteria)
      TicketFile->>Shared: WriteTicket writes .scratch/*/issues/*.md
    TicketFile-->>-ToTickets: written (WriteFiles joins)
  end
  ToTickets->>ToTickets_agent: PublishIssues (applyReadyLabel, nativeBlocking, readyLabel, sourceIssue, tickets, tracker, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues, problem
  Note over ToTickets: again: Fetch —fetched→ CheckExplored
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —noCodebase→ Breakdown
```
