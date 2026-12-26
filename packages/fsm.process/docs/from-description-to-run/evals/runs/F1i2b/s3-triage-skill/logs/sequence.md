```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  actor role_maintainer as maintainer
  Note over Triage: Intake
  Triage->>Triage_agent: Interpret (labels, request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, isMove, listState, move, notice, ref
  Triage->>Triage_agent: ListItems (askedState, labels, trackerConfig)
  Triage_agent-->>Triage: ListItems_rounds, attentionList
  Triage->>Triage_agent: LoadItem (labels, ref, trackerConfig)
  Triage_agent-->>Triage: LoadItem_rounds, candidate, notice, stateRoles
  Triage->>Person: PickItem: asks pickItem
  Person-->>Triage: answers pickItem
  Triage->>Person: SettleRoles: asks settleRoles
  Person-->>Triage: answers settleRoles
  Note over Triage: again: LoadItem —unresolved→ ListItems
  Note over Triage: again: PickItem —picked→ LoadItem
  Note over Triage: again: SettleRoles —settled→ Route
  Note over Triage: again: SettleRoles —unsettled→ ListItems
  Triage->>Triage_agent: Investigate (item, labels, repoDir, trackerConfig)
  Triage_agent-->>Triage: Investigate_rounds, assessment, reporterReplied
  Note over Triage: Override
  Triage->>Person: ChooseOverrideCategory: asks chooseOverrideCategory
  Person-->>Triage: answers chooseOverrideCategory
  Triage->>Person: ChooseWontfixReason: asks chooseWontfixReason
  Person-->>Triage: answers chooseWontfixReason
  Triage->>Person: OfferOverrideBrief: asks offerOverrideBrief
  Person-->>Triage: answers offerOverrideBrief
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: DraftOverrideComment (agentBriefGuide, item, outOfScopeGuide, override, overrideBrief, overrideCategory, overrideChange, overrideDraft, overrideReason, repoDir, trackerConfig)
  Triage_agent-->>Triage: DraftOverrideComment_rounds, overrideConcern, overrideDraft, overrideLocation, overrideScopeContent, overrideScopePath
  Triage->>Triage_agent: ApplyOverride (item, labels, override, overrideCategory, overrideDraft, overrideReason, overrideScopeContent, overrideScopePath, repoDir, trackerConfig)
  Triage_agent-->>Triage: ApplyOverride_rounds, overrideApplied, overrideItemLabels, overridePosted
  Note over Triage: again: ChooseOverrideCategory —categoryChosen→ SettleOverride
  Note over Triage: again: ChooseWontfixReason —reasonChosen→ SettleOverride
  Note over Triage: again: OfferOverrideBrief —briefAnswered→ SettleOverride
  Note over Triage: again: ConfirmOverride —changeAsked→ DraftOverrideComment
  Note over Triage: again: DraftOverrideComment —drafted→ ConfirmOverride
  Triage->>role_maintainer: TakeDirection: asks takeDirection
  role_maintainer-->>Triage: answers takeDirection
  Triage->>Triage_agent: MarkNeedsTriage (item, labels, trackerConfig)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, labelsNow
  Triage->>Triage_agent: Verify (assessment, direction, item, repoDir, trackerConfig)
  Triage_agent-->>Triage: Verify_rounds, findings
  Triage->>Person: ChooseOutcome: asks chooseOutcome
  Person-->>Triage: answers chooseOutcome
  Triage->>Triage_agent: GrillRound (assessment, direction, findings, grillAnswers, grillQuestions, item, repoDir, trackerConfig)
  Triage_agent-->>Triage: GrillRound_rounds, findings, grillQuestions
  Triage->>Triage_agent: Propose (assessment, direction, findings, item)
  Triage_agent-->>Triage: Propose_rounds, proposal
  Note over Triage: Apply
  Triage->>Triage_agent: Draft (comment.md, entry.md, agentBriefGuide, assessment, findings, item, note, outOfScopeGuide, proposal, repoDir, target, trackerConfig)
  Triage_agent-->>Triage: comment.md, entry.md, Draft_rounds, hasComment, implementedAt, outOfScopeFile, questions, whyNotDelegated
  Triage->>role_maintainer: Confirm: asks confirm
  role_maintainer-->>Triage: answers confirm
  Triage->>Triage_agent: Act (hasComment, item, labels, outOfScopeFile, repoDir, target, trackerConfig)
  Triage_agent-->>Triage: Act_rounds, applied, closed, commentUrl, labelsOnItem, outOfScopeWritten, problem
  Note over Triage: again: Confirm —corrected→ Draft
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: MarkNeedsTriage —labelled→ TakeDirection
  Note over Triage: again: Verify —claimConfirmed→ CheckGrilling
  Note over Triage: again: Verify —detailInsufficient→ CheckGrilling
  Note over Triage: again: Verify —nothingToCheck→ CheckGrilling
  Note over Triage: again: GrillRound —requestShaped→ Propose
  Note over Triage: again: Propose —outcomeProposed→ Apply
  Note over Triage: again: AnswerRound —roundAnswered→ GrillRound
  Note over Triage: again: AnswerRound —grillingStopped→ Propose
```
