```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  participant TicketFile as TicketFile
  participant Shared as Run's shared data
  Note over ToTickets: Context
  ToTickets->>ToTickets_agent: Fetch (reference.md, codebase, project, reference, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: reference.md, Fetch_rounds, problem, sourceIssue
  ToTickets->>role_user: AskSource: asks source
  role_user-->>ToTickets: answers source
  ToTickets->>ToTickets_agent: Explore (codebase.md, codebase)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  Note over ToTickets: again: Fetch —fetched→ CheckExplored
  Note over ToTickets: again: Fetch —unreadable→ AskSource
  Note over ToTickets: again: AskSource —newReference→ Fetch
  Note over ToTickets: again: AskSource —planGiven→ CheckExplored
  Note over ToTickets: again: AskSource —keepConversation→ CheckExplored
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (feedback, tickets)
  ToTickets_agent-->>ToTickets: Draft_rounds, feature, layers, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesRequested→ Draft
  loop each item of vars.tickets
    ToTickets->>+TicketFile: WriteTicketFiles spawns TicketFile (feature, id, title, delivers, blockedBy, acceptance, status)
      TicketFile->>Shared: WriteFile writes .scratch/*/issues/*-*.md
    TicketFile-->>-ToTickets: written (WriteTicketFiles joins)
  end
  ToTickets->>ToTickets_agent: PublishIssues (nativeBlocking, project, readyLabel, sourceIssue, tickets, tracker, trackerDoc)
  ToTickets_agent-->>ToTickets: PublishIssues_rounds, issues, publishProblem
  Note over ToTickets: again: Context —noCodebase→ Breakdown
  Note over ToTickets: again: PublishIssues —checkFailed→ ReportIncomplete
  Note over ToTickets: again: PublishIssues —failed→ ReportIncomplete
```
