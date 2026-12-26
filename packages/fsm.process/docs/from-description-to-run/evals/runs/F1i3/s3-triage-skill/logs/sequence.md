```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Choose
  Triage->>Triage_agent: ReadRequest (request)
  Triage_agent-->>Triage: ReadRequest_rounds, askedMove, askedNumber, askedView, askedWhy, moveReason, moveTo, notice, number, view
  Triage->>Person: TellSetup: asks tellSetup
  Person-->>Triage: answers tellSetup
  Triage->>Triage_agent: LookUpItem (labels, number, tracker)
  Triage_agent-->>Triage: LookUpItem_rounds, found, item, notice
  Triage->>Triage_agent: BuildListing (labels, tracker, view)
  Triage_agent-->>Triage: BuildListing_rounds, inState, listing, needsInfo, needsTriage, unlabeled
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: PickItem: asks pickItem
  Person-->>Triage: answers pickItem
  Note over Triage: again: LookUpItem —itemMissing→ BuildListing
  Note over Triage: again: ResolveConflict —conflictResolved→ RouteMove
  Note over Triage: again: PickItem —itemPicked→ LookUpItem
  Note over Triage: Gather
  Triage->>Triage_agent: ReadItem (item, labels, tracker)
  Triage_agent-->>Triage: established, gatheredState, openQuestions, reporterReplied, summary
  Triage->>Triage_agent: MoveToTriage (item, labels, tracker)
  Triage_agent-->>Triage: MoveToTriage_rounds, gatheredState, stateRolesAfter
  Triage->>Triage_agent: CheckCodebase (established, gatheredState, item, openQuestions, repository, summary)
  Triage_agent-->>Triage: CheckCodebase_rounds, codebase, context, existingImplementation, priorRejection, searched
  Note over Triage: again: MoveToTriage —moved→ CheckCodebase
  Note over Triage: Override
  Triage->>Person: AskBrief: asks askBrief
  Person-->>Triage: answers askBrief
  Triage->>Person: AskWhy: asks askWhy
  Person-->>Triage: answers askWhy
  Triage->>Triage_agent: Draft (guides, item, labels, override, repository, tracker, why, writeBrief)
  Triage_agent-->>Triage: Draft_rounds, draft
  Triage->>Person: Confirm: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: Act (draft, item, labels, override, repository, tracker)
  Triage_agent-->>Triage: Act_rounds, overrideRecord
  Note over Triage: again: AskBrief —briefWanted→ Draft
  Note over Triage: again: AskBrief —briefSkipped→ Draft
  Note over Triage: again: AskWhy —reasonGiven→ Draft
  Note over Triage: again: Confirm —changesAsked→ Draft
  Note over Triage: Settle
  Triage->>Triage_agent: Recommend (context, item)
  Triage_agent-->>Triage: Recommend_rounds, recommendation
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context, item, repository)
  Triage_agent-->>Triage: Verify_rounds, newFindings, verification
  Triage->>Triage_agent: Grill (answers, context, direction, established, item, questions, repository, verification)
  Triage_agent-->>Triage: Grill_rounds, established, newFindings, questions
  Triage->>Triage_agent: Conclude (answers, context, direction, established, item, newFindings, questions, recommendation, verification)
  Triage_agent-->>Triage: Conclude_rounds, decision, recommendation
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: Verify —verified→ Proceed
  Note over Triage: again: Grill —shaped→ Conclude
  Note over Triage: again: Conclude —pictureChanged→ Direct
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —stopped→ Conclude
  Note over Triage: Apply
  Triage->>Triage_agent: DraftApplyBrief (comment.md, context, decision, guides, item, repository, tracker)
  Triage_agent-->>Triage: comment.md, DraftApplyBrief_rounds, whyHuman
  Triage->>Triage_agent: RecordApplyRejection (context, decision, guides, item, repository)
  Triage_agent-->>Triage: RecordApplyRejection_rounds, outOfScopeFile, rejectionEntry, rejectionPath
  Triage->>Triage_agent: DraftApplyClosing (comment.md, context, decision, item, outOfScopeFile, tracker)
  Triage_agent-->>Triage: comment.md, DraftApplyClosing_rounds, pointer
  Triage->>Triage_agent: SetApplyRoles (commentRef, decision, item, labels, outOfScopeFile, postedComment, tracker)
  Triage_agent-->>Triage: SetApplyRoles_rounds, closed, labelsNow, record
  Triage->>Triage_agent: PostApplyComment (comment.md, item, tracker)
  Triage_agent-->>Triage: PostApplyComment_rounds, commentRef, postedComment, ref
  Note over Triage: again: PickApplyComment —progressDue→ ComposeApplyNotes
  Note over Triage: again: ComposeApplyNotes —composed→ PostApplyComment
  Note over Triage: again: RecordApplyRejection —recorded→ DraftApplyClosing
  Note over Triage: again: DraftApplyClosing —drafted→ PostApplyComment
  Note over Triage: again: PostApplyComment —posted→ SetApplyRoles
```
