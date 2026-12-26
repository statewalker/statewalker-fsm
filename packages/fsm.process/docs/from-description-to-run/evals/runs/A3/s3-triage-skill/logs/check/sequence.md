```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, mode, number, outcome, question, status, why, words
  Note over Triage: Attention
  Triage->>Triage_agent: Collect (externalRule, labels, prsInScope, repo)
  Triage_agent-->>Triage: Collect_rounds, items
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: AnswerQuestion (answer.md, labels, prsInScope, question, repo)
  Triage_agent-->>Triage: answer.md, AnswerQuestion_rounds, numbers
  Triage->>Triage_agent: ReadItem (labels, number, repo)
  Triage_agent-->>Triage: ReadItem_rounds, category, current, kind, replied, reporter, stateLabels, status, title
  Triage->>role_maintainer: ResolveConflict: asks conflict
  role_maintainer-->>Triage: answers conflict
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (gathered.md)
  Triage_agent-->>Triage: gathered.md, Gather_rounds, docs, established, implementedAt, openQuestions, rejections, resolved, searched
  Triage->>Triage_agent: Recommend (gathered.md, recommendation.md, implementedAt, openQuestions, rejections)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState
  Triage->>role_maintainer: Direct: asks direction
  role_maintainer-->>Triage: answers direction
  Triage->>Triage_agent: Verify (gathered.md, verification.md, category, words)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, verification
  Triage->>role_maintainer: Decide: asks decision
  role_maintainer-->>Triage: answers decision
  Triage->>Triage_agent: Grill (gathered.md, verification.md, answers, docs, enough, openQuestions, questions, resolved, skillsDir, words)
  Triage_agent-->>Triage: Grill_rounds, docs, docsChanged, newResolved, questions, resolved
  Triage->>role_maintainer: AnswerRound: asks round
  role_maintainer-->>Triage: answers round
  Note over Triage: again: Grill —shaped→ Decide
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Note over Triage: again: AnswerRound —grillingStopped→ Decide
  Triage->>role_maintainer: ConfirmUnusual: asks unusual
  role_maintainer-->>Triage: answers unusual
  Triage->>role_maintainer: AskWhy: asks reason
  role_maintainer-->>Triage: answers reason
  Triage->>role_maintainer: AskBrief: asks brief
  role_maintainer-->>Triage: answers brief
  Triage->>Triage_agent: Compose (comment.md, rejection.md, briefGuide, category, codePath, implementedAt, kind, number, outOfScopeGuide, outcome, rejections, repo, repoDir, reporter, resolved, title, verification, why, words)
  Triage_agent-->>Triage: comment.md, rejection.md, Compose_rounds, composed, kbPath, livesAt, reporterQuestions, whyHuman
  Triage->>role_maintainer: ConfirmPlan: asks confirm
  role_maintainer-->>Triage: answers confirm
  Triage->>Triage_agent: Apply (plan.md, category, composed, kbPath, kind, labels, number, outcome, repo, repoDir, why)
  Triage_agent-->>Triage: Apply_rounds, appliedLabels, closed, commentUrl, kbWritten
  Note over Triage: again: Interpret —override→ ReadItem
  Note over Triage: again: Attention —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ Route
  Note over Triage: again: Evaluate —decided→ CheckMove
  Note over Triage: again: ConfirmUnusual —confirmed→ Prepare
  Note over Triage: again: ConfirmUnusual —changed→ CheckMove
  Note over Triage: again: AskWhy —explained→ Prepare
  Note over Triage: again: AskBrief —briefSettled→ Prepare
  Note over Triage: again: Compose —composed→ Plan
  Note over Triage: again: ConfirmPlan —confirmed→ Apply
  Note over Triage: again: ConfirmPlan —sentBack→ Compose
```
