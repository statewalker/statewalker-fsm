```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  actor Person
  Note over Triage: Request
  Triage->>Triage_agent: Interpret (request, trackerConfig)
  Triage_agent-->>Triage: Interpret_rounds, askedList, askedState, found, item, note, overrideState, problem, wanted
  Triage->>Triage_agent: ListItems (trackerConfig, wanted)
  Triage_agent-->>Triage: ListItems_rounds, listing, sections
  Triage->>role_maintainer: PickItem: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ResolveNumber (overrideState, pickedNumber, trackerConfig)
  Triage_agent-->>Triage: ResolveNumber_rounds, found, item, note
  Note over Triage: again: Interpret —moveUnplaced→ ListItems
  Note over Triage: again: ResolveNumber —notFound→ PickItem
  Note over Triage: Assess
  Triage->>Triage_agent: ReadLabels (item, trackerConfig)
  Triage_agent-->>Triage: ReadLabels_rounds, currentLabels, reporterReplied, stateRoles
  Triage->>Person: AskStateRole: asks askStateRole
  Person-->>Triage: answers askStateRole
  Triage->>Triage_agent: SetStateLabel (currentState, item, trackerConfig)
  Triage_agent-->>Triage: SetStateLabel_rounds, currentLabels, stateRoles
  Triage->>Triage_agent: Investigate (currentLabels, currentState, item, repository, trackerConfig)
  Triage_agent-->>Triage: Investigate_rounds, assessment
  Triage->>Person: AskDirection: asks askDirection
  Person-->>Triage: answers askDirection
  Triage->>Person: ConfirmTransition: asks confirmTransition
  Person-->>Triage: answers confirmTransition
  Note over Triage: again: AskStateRole —roleChosen→ SetStateLabel
  Note over Triage: again: SetStateLabel —labelled→ Investigate
  Note over Triage: again: ConfirmTransition —directionReconsidered→ AskDirection
  Note over Triage: Override
  Triage->>Triage_agent: ReadOverrideItem (item, overrideState, repository, trackerConfig)
  Triage_agent-->>Triage: ReadOverrideItem_rounds, category, closeReason, comment, currentStates, locationNote, outOfScopePath, outOfScopeRecord, ownerNote, warning, writeBrief
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Person: AskCloseReason: asks askCloseReason
  Person-->>Triage: answers askCloseReason
  Triage->>Triage_agent: DraftOverrideComment (category, closeReason, comment, item, overrideState, ownerNote, repository, request, trackerConfig, writeBrief)
  Triage_agent-->>Triage: DraftOverrideComment_rounds, body, category, comment, established, implementedAt, locationNote, outOfScopePath, outOfScopeRecord, questions, reporter
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: ApplyOverride (category, comment, item, outOfScopePath, outOfScopeRecord, overrideState, repository, trackerConfig)
  Triage_agent-->>Triage: ApplyOverride_rounds, categoryRole, closed, commentUrl, extraRoles, recordPath, stateRole
  Note over Triage: again: AskBrief —briefChosen→ DraftOverrideComment
  Note over Triage: again: AskCloseReason —reasonChosen→ DraftOverrideComment
  Note over Triage: again: DraftOverrideComment —unlocated→ AskCloseReason
  Note over Triage: again: ConfirmOverride —changeAsked→ DraftOverrideComment
  Note over Triage: Settle
  Triage->>Triage_agent: Grill (assessment, direction, grillAnswers, grillEstablished, grillOpen, grillQuestions, item, latestCategory, latestCloseReason, latestState, repository, verification)
  Triage_agent-->>Triage: Grill_rounds, grillEstablished, grillOpen, grillQuestions
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Triage->>Triage_agent: DraftOutcome (assessment, direction, grillAnswers, grillEstablished, grillOpen, grillQuestions, item, latestCategory, latestCloseReason, latestState, maintainerNotes, maintainerRuled, outcome, repository, verification)
  Triage_agent-->>Triage: DraftOutcome_rounds, changeNote, outcome
  Triage->>role_maintainer: ConfirmChange: asks confirmChange
  role_maintainer-->>Triage: answers confirmChange
  Note over Triage: again: TakeDirection —directionStands→ Grill
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —grillingStopped→ DraftOutcome
  Note over Triage: again: ConfirmChange —redirected→ DraftOutcome
  Note over Triage: again: ConfirmChange —directionKept→ DraftOutcome
  Triage->>Triage_agent: Check (assessment, direction, item, repository, trackerConfig)
  Triage_agent-->>Triage: Check_rounds, codePath, evidence, missing, recommendation, recommendationReason, result, verification
  Triage->>Person: ReportConfirmed: asks reportConfirmed
  Person-->>Triage: answers reportConfirmed
  Triage->>Person: Choose: asks choose
  Person-->>Triage: answers choose
  Triage->>Triage_agent: RecordOutOfScope (record.md, item, outcome)
  Triage_agent-->>Triage: record.md, RecordOutOfScope_rounds, recordPath
  Triage->>Triage_agent: Compose (comment.md, item, outcome, recordPath)
  Triage_agent-->>Triage: comment.md, Compose_rounds
  Triage->>Triage_agent: Publish (comment.md, commentDue, item, outcome)
  Triage_agent-->>Triage: Publish_rounds, closed, commentUrl, labels
  Note over Triage: again: ReportConfirmed —claimReported→ Settle
  Note over Triage: again: Choose —claimReported→ Settle
  Note over Triage: again: RecordOutOfScope —recorded→ Compose
  Note over Triage: again: Compose —composed→ Publish
```
