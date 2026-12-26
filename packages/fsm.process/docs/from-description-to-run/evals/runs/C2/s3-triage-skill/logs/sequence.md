%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret (repo, request, trackerConfig)
  Triage_agent-->>Triage: Interpret_rounds, direction, item, mode, outcome, target
  Note over Triage: Attention
  Triage->>Triage_agent: Survey (labels, repo, trackerConfig)
  Triage_agent-->>Triage: Survey_rounds, needsInfo, needsTriage, unlabeled
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Triage_agent: Lookup (listing.md, labels, repo, request, trackerConfig)
  Triage_agent-->>Triage: listing.md, Lookup_rounds
  Triage->>Triage_agent: ReadItem (item, labels, repo, trackerConfig)
  Triage_agent-->>Triage: ReadItem_rounds, category, current, kind, priorNotes, priorSummary, replied, reporter, stateRoles, title
  Triage->>Person: ResolveRoles: asks roles
  Person-->>Triage: answers roles
  Triage->>Triage_agent: Gather (context.md, item, kind, priorNotes, repo, trackerConfig)
  Triage_agent-->>Triage: context.md, Gather_rounds, implementedAt, priorRejections, searched
  Triage->>Person: OfferBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Person: AskReason: asks why
  Person-->>Triage: answers why
  Triage->>Person: ConfirmMove: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, implementedAt, item, kind, priorNotes, priorRejections, replied, searched, title)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, outcome
  Triage->>Person: Direct: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: WriteBrief (comment.md, briefGuide, category, direction, item, kind, repo, target, trackerConfig)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds
  Triage->>Triage_agent: WriteNotes (comment.md, direction, item, kind, repo, reporter, target, trackerConfig)
  Triage_agent-->>Triage: comment.md, WriteNotes_rounds, reporterQuestions
  Triage->>Triage_agent: WriteClosing (comment.md, out-of-scope.md, category, direction, implementedAt, item, kind, outOfScopeGuide, outcome, priorRejections, repo, trackerConfig)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, WriteClosing_rounds, implementedAt, outOfScopePath
  Triage->>Triage_agent: Apply (out-of-scope.md, category, commentKind, item, kind, labels, outOfScopePath, repo, target, trackerConfig)
  Triage_agent-->>Triage: Apply_rounds, appliedCategory, appliedState, closed, commentUrl, filed
  Triage->>Triage_agent: Verify (context.md, verification.md, category, direction, item, kind, outcome, repo, trackerConfig)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, finding, outcome, result
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Triage_agent: Grill (context.md, grilling.md, verification.md, answers, category, direction, item, kind, outcome, questions, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, docsUpdated, finding, questions
  Triage->>Person: Answer: asks answers
  Person-->>Triage: answers answers
  Note over Triage: again: Attention —picked→ ReadItem
  Note over Triage: again: ResolveRoles —resolved→ RouteItem
  Note over Triage: again: OfferBrief —wanted→ ConfirmMove
  Note over Triage: again: OfferBrief —skipped→ ConfirmMove
  Note over Triage: again: AskReason —explained→ ConfirmMove
  Note over Triage: again: WriteBrief —written→ Apply
  Note over Triage: again: WriteNotes —written→ Apply
  Note over Triage: again: WriteClosing —written→ Apply
  Note over Triage: again: CheckTransition —usual→ ChooseComment
  Note over Triage: again: Settle —settled→ CheckTransition
  Note over Triage: again: ConfirmUnusual —confirmed→ ChooseComment
  Note over Triage: again: ConfirmUnusual —chooseAgain→ Direct
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: Answer —answered→ Grill
  Note over Triage: again: Answer —stopped→ Settle
