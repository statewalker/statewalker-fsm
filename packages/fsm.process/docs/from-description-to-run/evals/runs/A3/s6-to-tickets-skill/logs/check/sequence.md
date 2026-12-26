```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  ToTickets->>ToTickets_agent: Fetch (source.md, reference, repo, tracker, trackerDoc, trackerRepo)
  ToTickets_agent-->>ToTickets: source.md, Fetch_rounds, parent, problem
  ToTickets->>ToTickets_agent: Draft (feedback, request, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, tickets
  ToTickets->>ToTickets_agent: Explore (codebase.md, repo, request)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteTicketFiles spawns TicketFile (feature, number, title, delivers, snippet, blockedBy, criteria, status)
      TicketFile->>Shared: WriteFile writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteTicketFiles joins)
  end
  ToTickets->>ToTickets_agent: PublishIssues (labelTickets, parent, readyLabel, tickets, tracker, trackerDoc, trackerRepo)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, blocking, issues, missing, problem
  Note over ToTickets: again: Fetch —fetched→ CheckExplored
  Note over ToTickets: again: Explore —explored→ Draft
  Note over ToTickets: again: Explore —noCodebase→ Draft
  Note over ToTickets: again: Quiz —changesAsked→ Draft
```
