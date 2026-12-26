```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, item, mode, notice, target, view
  Note over Triage: Find
  Triage->>Triage_agent: Discover (externalRule, prsInScope, view)
  Triage_agent-->>Triage: Discover_rounds, items
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: Inspect
  Triage->>Triage_agent: Read (item)
  Triage_agent-->>Triage: Read_rounds, category, established, from, kind, notice, replied, reporter, stateRoles, title
  Triage->>role_maintainer: Conflict: asks conflict
  role_maintainer-->>Triage: answers conflict
  Note over Triage: again: Conflict —resolved→ Mode
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (context.md)
  Triage_agent-->>Triage: context.md, Gather_rounds, established, implementedAt, outstanding, priorRejection, resolved, searchedIn
  Triage->>Triage_agent: Recommend (context.md, established, implementedAt, outstanding, priorRejection)
  Triage_agent-->>Triage: Recommend_rounds, reasoning, suggestedCategory, suggestedTarget, summary
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context.md, category, direction)
  Triage_agent-->>Triage: Verify_rounds, codePath, report, verification
  Note over Triage: Settle
  Triage->>role_maintainer: AskBrief: asks brief
  role_maintainer-->>Triage: answers brief
  Triage->>role_maintainer: Confirm: asks confirm
  role_maintainer-->>Triage: answers confirm
  Note over Triage: again: Check —unusual→ Confirm
  Note over Triage: again: AskBrief —briefAccepted→ Confirm
  Note over Triage: again: AskBrief —briefSkipped→ Confirm
  Note over Triage: Discuss
  Triage->>role_maintainer: Decide: asks decide
  role_maintainer-->>Triage: answers decide
  Triage->>Triage_agent: Grill (context.md, answers, established, outstanding, questions)
  Triage_agent-->>Triage: Grill_rounds, decisions, docsChanged, established, questions
  Triage->>role_maintainer: Answer: asks answer
  role_maintainer-->>Triage: answers answer
  Note over Triage: again: Grill —settled→ Decide
  Note over Triage: again: Answer —answered→ Grill
  Note over Triage: again: Answer —stopped→ Decide
  Note over Triage: Write
  Triage->>Triage_agent: Brief (comment.md, codePath, docs, role)
  Triage_agent-->>Triage: comment.md, Brief_rounds, criteria, whyHuman
  Triage->>Triage_agent: Notes (comment.md, established, reporter)
  Triage_agent-->>Triage: comment.md, Notes_rounds, needed
  Triage->>Triage_agent: Refuse (comment.md, rejection.md, category, docs, target)
  Triage_agent-->>Triage: comment.md, rejection.md, Refuse_rounds, kbPath, pointer
  Triage->>Triage_agent: Post (categoryLabel, commented, dropLabels, item, kbPath, kind, role, stateLabel)
  Triage_agent-->>Triage: Post_rounds, closed, commentUrl, finalLabels, kbWritten, missing
  Note over Triage: again: Interpret —moveAsked→ Inspect
  Note over Triage: again: Find —picked→ Inspect
  Note over Triage: again: Evaluate —refuted→ Discuss
  Note over Triage: again: Evaluate —insufficient→ Discuss
  Note over Triage: again: Evaluate —setAside→ Settle
  Note over Triage: again: Settle —confirmed→ Write
  Note over Triage: again: Settle —reconsidered→ Discuss
  Note over Triage: again: Discuss —decided→ Settle
  Note over Triage: again: Write —silent→ Post
```
