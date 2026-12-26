```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  actor role_maintainer as maintainer
  Note over Triage: Intake
  Triage->>Triage_agent: Interpret (labels, listing, reply, request, tracker)
  Triage_agent-->>Triage: Interpret_rounds, askedFor, attention, attentionAsked, item, itemRef, note, problem, query, requestedState, targetState
  Triage->>Triage_agent: Query (askedFor, attentionAsked, labels, tracker)
  Triage_agent-->>Triage: Query_rounds, listing
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Note over Triage: again: Fallback —askAgain→ Pick
  Note over Triage: again: Fallback —listAsked→ Query
  Note over Triage: again: Pick —replied→ Interpret
  Note over Triage: Assess
  Triage->>Triage_agent: ReadItem (itemRef, labels, tracker)
  Triage_agent-->>Triage: ReadItem_rounds, item, priorNotes, reporterReplied, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: MoveState (currentState, itemRef, labels, tracker)
  Triage_agent-->>Triage: MoveState_rounds, stateLabels
  Triage->>Triage_agent: Investigate (item, itemRef, priorNotes, repoDir)
  Triage_agent-->>Triage: Investigate_rounds, codebaseSummary, priorRejections, redundancy
  Triage->>Triage_agent: Recommend (codebaseSummary, currentState, item, itemRef, labels, priorNotes, priorRejections, redundancy)
  Triage_agent-->>Triage: Recommend_rounds, assessment, recommendation
  Note over Triage: again: SortState —replied→ MoveState
  Note over Triage: again: ResolveConflict —resolved→ MoveState
  Note over Triage: again: ResolveConflict —resolvedReplied→ MoveState
  Note over Triage: again: MoveState —moved→ Investigate
  Note over Triage: Override
  Triage->>Triage_agent: ReadCurrentRoles (itemRef, labels, tracker)
  Triage_agent-->>Triage: ReadCurrentRoles_rounds, categoryRoles, conflictAccepted, explanation, stateRoles, wontfixReason, writeBrief
  Triage->>Person: ConfirmConflict: asks confirmConflict
  Person-->>Triage: answers confirmConflict
  Triage->>Person: AskOverrideBrief: asks askOverrideBrief
  Person-->>Triage: answers askOverrideBrief
  Triage->>Person: AskWontfixReason: asks askWontfixReason
  Person-->>Triage: answers askWontfixReason
  Triage->>Triage_agent: DraftOverride (categoryRoles, explanation, guides, itemRef, repoDir, targetState, tracker, wontfixReason, writeBrief)
  Triage_agent-->>Triage: DraftOverride_rounds, category, comment, finding, record, recordPath
  Triage->>Person: ConfirmOverride: asks confirmOverride
  Person-->>Triage: answers confirmOverride
  Triage->>Triage_agent: ActOnOverride (category, comment, itemRef, labels, record, recordPath, repoDir, targetState, tracker)
  Triage_agent-->>Triage: ActOnOverride_rounds, appliedLabels, closed, commentUrl
  Note over Triage: again: ConfirmConflict —accepted→ CheckOverride
  Note over Triage: again: AskOverrideBrief —answered→ DraftOverride
  Note over Triage: again: AskWontfixReason —answered→ DraftOverride
  Note over Triage: again: DraftOverride —notFound→ AskWontfixReason
  Note over Triage: again: ConfirmOverride —revise→ DraftOverride
  Note over Triage: Settle
  Triage->>Person: PresentRecommendation: asks presentRecommendation
  Person-->>Triage: answers presentRecommendation
  Triage->>Triage_agent: Verify (assessment, directedCategory, itemRef, openQuestions, repoDir, tracker)
  Triage_agent-->>Triage: Verify_rounds, codePath, missingDetails, openQuestions, suggestedReason, suggestedState, suggestion, tried, verification
  Triage->>Person: Report: asks report
  Person-->>Triage: answers report
  Triage->>Person: ConfirmUnusual: asks confirmUnusual
  Person-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: GrillRound (assessment, directedCategory, directedReason, directedState, established, grillLog, itemRef, openQuestions, repoDir, tracker, verification)
  Triage_agent-->>Triage: GrillRound_rounds, docsUpdated, established, openQuestions, roundQuestions, suggestedReason, suggestedState, suggestion
  Triage->>Person: GrillAnswers: asks grillAnswers
  Person-->>Triage: answers grillAnswers
  Note over Triage: again: Verify —disproved→ Report
  Note over Triage: again: Verify —insufficient→ Report
  Note over Triage: again: Report —directed→ CheckTransition
  Note over Triage: again: ConfirmUnusual —confirmed→ CheckTransition
  Note over Triage: again: ConfirmUnusual —reconsidered→ Report
  Note over Triage: again: ConfirmUnusual —restarted→ PresentRecommendation
  Note over Triage: again: GrillRound —shaped→ Report
  Note over Triage: again: GrillAnswers —answered→ GrillRound
  Note over Triage: again: GrillAnswers —stopped→ Report
  Triage->>Triage_agent: RecordRejectedRequest (assessment, decision, guides, itemRef, repoDir)
  Triage_agent-->>Triage: RecordRejectedRequest_rounds, outOfScopeFile, outOfScopeName
  Triage->>Triage_agent: DraftDecisionComment (draft.md, assessment, commentKind, decision, guides, itemRef, repoDir)
  Triage_agent-->>Triage: draft.md, DraftDecisionComment_rounds, hasComment, livesAt
  Triage->>Triage_agent: ApplyDecision (comment.md, decision, hasComment, itemRef, labels, repoDir, tracker, wantedLabels)
  Triage_agent-->>Triage: ApplyDecision_rounds, closed, commentUrl, labelsAfter
  Note over Triage: again: RecordRejectedRequest —rejectionRecorded→ DraftDecisionComment
  Note over Triage: again: DraftDecisionComment —commentSkipped→ ComposeDecisionComment
```
