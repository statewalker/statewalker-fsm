```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, item, mode, status
  Note over Triage: Survey
  Triage->>Triage_agent: Search (askedState, mode)
  Triage_agent-->>Triage: Search_rounds, items
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ReadItem (item)
  Triage_agent-->>Triage: ReadItem_rounds, currentCategory, itemKind, replied, stateRoles, status, title
  Triage->>role_maintainer: ResolveConflict: asks conflict
  role_maintainer-->>Triage: answers conflict
  Triage->>role_maintainer: ConfirmMove: asks move
  role_maintainer-->>Triage: answers move
  Note over Triage: Evaluate
  Triage->>Triage_agent: Assess (assessment.md, replied)
  Triage_agent-->>Triage: assessment.md, Assess_rounds, implementedAt, recommendedCategory, recommendedState, searched
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (assessment.md, verification.md, category)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, verificationResult
  Triage->>role_maintainer: Decide: asks decide
  role_maintainer-->>Triage: answers decide
  Triage->>Triage_agent: Grill (assessment.md, grilling.md, verification.md, answers, questions)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, docsChanged, grilled, questions
  Triage->>role_maintainer: Answer: asks answer
  role_maintainer-->>Triage: answers answer
  Note over Triage: again: Direct —reassess→ Assess
  Note over Triage: again: Grill —settled→ Decide
  Note over Triage: again: Answer —answered→ Grill
  Note over Triage: again: Answer —stopped→ Decide
  Triage->>role_maintainer: ConfirmUnusual: asks unusual
  role_maintainer-->>Triage: answers unusual
  Triage->>Triage_agent: Draft (comment.md, knowledge.md, category, currentState, guidance, implementedAt, item, itemKind, target, wontfixReason)
  Triage_agent-->>Triage: comment.md, knowledge.md, Draft_rounds, knowledgePath, livesAt, whyHuman
  Triage->>Triage_agent: Apply (category, hasComment, item, itemKind, knowledgePath, target)
  Triage_agent-->>Triage: applied.md, Apply_rounds, closed, commentUrl, knowledgeWritten, labelsNow
  Note over Triage: again: Interpret —query→ Survey
  Note over Triage: again: Interpret —triage→ ReadItem
  Note over Triage: again: Survey —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ CheckRoles
  Note over Triage: again: Evaluate —apply→ Gate
  Note over Triage: again: ConfirmUnusual —confirmed→ Gate
  Note over Triage: again: ConfirmUnusual —changed→ Gate
  Note over Triage: again: Draft —drafted→ Apply
```
