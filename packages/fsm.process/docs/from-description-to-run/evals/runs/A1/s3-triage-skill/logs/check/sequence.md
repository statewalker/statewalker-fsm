```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, guidance, item, mode, moveConfirmed, outcome, verdict, view
  Note over Triage: Show
  Triage->>Triage_agent: Discover (view)
  Triage_agent-->>Triage: Discover_rounds, items
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Triage_agent: Inspect (item)
  Triage_agent-->>Triage: Inspect_rounds, category, kind, reporterReplied, stateRoles, title
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Triage_agent: Gather (context.md, item, kind, title)
  Triage_agent-->>Triage: context.md, Gather_rounds, implementedAt, priorRejections, searched
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, implementedAt, item, kind, priorRejections, stateRoles)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedOutcome
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Person: AskBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Person: ConfirmMove: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: Apply (category, commentWanted, item, kbPath, kind, outcome)
  Triage_agent-->>Triage: Apply_rounds, closed, commentUrl, rolesNow
  Triage->>Triage_agent: Draft (comment.md, out-of-scope.md, briefGuide, category, guidance, implementedAt, item, kind, outOfScopeGuide, outcome, title)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, Draft_rounds, because, kbPath, openQuestions
  Triage->>Person: Direct: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: Verify (context.md, verification.md, category, guidance, item, kind)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, verdict
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, verification.md, answers, category, guidance, item, questions)
  Triage_agent-->>Triage: GLOSSARY.md, docs/adr/*.md, grilling.md, Grill_rounds, questions
  Triage->>Person: Answer: asks answers
  Person-->>Triage: answers answers
  Note over Triage: again: Interpret —move→ Inspect
  Note over Triage: again: Show —picked→ Inspect
  Note over Triage: again: ResolveConflict —settledRole→ CheckRoles
  Note over Triage: again: ConfirmUnusual —confirmed→ CheckMove
  Note over Triage: again: ConfirmUnusual —reconsidered→ Direct
  Note over Triage: again: AskBrief —briefWanted→ ConfirmMove
  Note over Triage: again: AskBrief —briefUnwanted→ ConfirmMove
  Note over Triage: again: ConfirmMove —confirmedComment→ Draft
  Note over Triage: again: ConfirmMove —confirmedRoles→ Apply
  Note over Triage: again: Draft —drafted→ Apply
  Note over Triage: again: Direct —settled→ CheckMove
  Note over Triage: again: Settle —settled→ CheckMove
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: Answer —answered→ Grill
  Note over Triage: again: Answer —stopped→ Settle
```
