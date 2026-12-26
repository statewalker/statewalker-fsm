```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, item, mode, namedItem, namedOutcome, namedRole, note, outcome, said, view
  Note over Triage: Browse
  Triage->>Triage_agent: Survey (view)
  Triage_agent-->>Triage: Survey_rounds, listed, prsInScope
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ReadItem (item)
  Triage_agent-->>Triage: ReadItem_rounds, currentCategory, currentState, hasNotes, kind, replied, stateRoles, title
  Triage->>role_maintainer: ResolveConflict: asks conflict
  role_maintainer-->>Triage: answers conflict
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (dossier.md, hasNotes, item, kind, replied, title)
  Triage_agent-->>Triage: dossier.md, Gather_rounds, implementedAt, resembling, searched
  Triage->>Triage_agent: Recommend (dossier.md, implementedAt, item)
  Triage_agent-->>Triage: dossier.md, Recommend_rounds, suggestedCategory, suggestedNext, suggestedOutcome
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (dossier.md, item, kind, note, suggestedCategory)
  Triage_agent-->>Triage: dossier.md, Verify_rounds, codePath, needsGrilling, ran, suggestedNext, suggestedOutcome, verdict
  Triage->>Triage_agent: Grill (dossier.md, answers, established, item, note, questions)
  Triage_agent-->>Triage: dossier.md, Grill_rounds, docsUpdated, established, questions, suggestedNext, suggestedOutcome
  Triage->>role_maintainer: AnswerRound: asks round
  role_maintainer-->>Triage: answers round
  Note over Triage: again: Direct —reconsiderAsked→ Recommend
  Note over Triage: again: Verify —verified→ Direct
  Note over Triage: again: Grill —shaped→ Direct
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —grillingStopped→ Direct
  Note over Triage: Change
  Triage->>role_maintainer: ConfirmOverride: asks override
  role_maintainer-->>Triage: answers override
  Triage->>role_maintainer: ConfirmUnusual: asks unusual
  role_maintainer-->>Triage: answers unusual
  Triage->>Triage_agent: Compose (comment.md, kept.md, briefGuide, category, established, item, kind, note, outOfScopeGuide, outcome)
  Triage_agent-->>Triage: comment.md, kept.md, Compose_rounds, asked, keptFile, livesAt, whyHuman
  Triage->>Triage_agent: Apply (comment.md, kept.md, category, item, keptFile, kind, outcome, withComment)
  Triage_agent-->>Triage: Apply_rounds, appliedRoles, closed, commentUrl, keptIn, problem
  Note over Triage: again: ConfirmOverride —confirmed→ NeedComment
  Note over Triage: again: ConfirmUnusual —accepted→ NeedComment
  Note over Triage: again: ConfirmUnusual —changed→ CheckMove
  Note over Triage: again: Compose —composed→ Apply
  Note over Triage: again: Interpret —roleAsked→ Browse
  Note over Triage: again: Interpret —moveAsked→ ReadItem
  Note over Triage: again: Browse —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: again: Evaluate —decided→ Change
```
