# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4438 lines) into 145 files (29868 lines). 98 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 190 pairs, 57 covering routes; 20 ms)
cases: ok (77 table leaves, 47344 cases, 64 from cases.json; 2884 ms)
  paths-needed: 26 crossings, 26 covered, 0 no path checks; keep 3 of 99 paths: answer-grill-cancelled, real-as-given, recommend-wontfix-recommended-human-brief-needed
  branches: 19 decision branches, 19 taken by a path
PASS       answer-grill-cancelled (cancelled)
PASS       answer-grill-grill-answered-asked-again (readyForHuman)
PASS       answer-grill-grill-answered (readyForHuman)
PASS       as-given (readyForAgent)
PASS       begin-triage-check-failed (workStopped)
PASS       begin-triage-failed (workStopped)
PASS       cancelled (cancelled)
PASS       close-check-failed (workStopped)
PASS       close-failed (workStopped)
PASS       close-rejected-check-failed (workStopped)
PASS       close-rejected-failed (workStopped)
PASS       confirm-close-cancelled (cancelled)
PASS       confirm-close-close-confirmed-sets-2 (wontfix)
PASS       confirm-close-close-confirmed-sets (wontfix)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-move-move-confirmed-sets-2 (readyForAgent)
PASS       confirm-move-move-confirmed-sets (readyForAgent)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-change-asked (readyForHuman)
PASS       direct-cancelled (cancelled)
PASS       direct-outcome-settled-sets-2-human-brief-needed (readyForHuman)
PASS       direct-verify-asked-sets-2 (readyForHuman)
PASS       draft-agent-brief-check-failed (workStopped)
PASS       draft-agent-brief-failed (workStopped)
PASS       draft-agent-brief-revised (readyForAgent)
PASS       draft-closing-check-failed (workStopped)
PASS       draft-closing-failed (workStopped)
PASS       draft-closing-revised (wontfix)
PASS       draft-human-brief-check-failed (workStopped)
PASS       draft-human-brief-failed (workStopped)
PASS       draft-notes-check-failed (workStopped)
PASS       draft-notes-failed (workStopped)
PASS       draft-notes-revised (needsInfo)
PASS       draft-progress-check-failed (workStopped)
PASS       draft-progress-failed (workStopped)
PASS       draft-progress-revised (needsTriage)
PASS       draft-rejection-check-failed (workStopped)
PASS       draft-rejection-failed (workStopped)
PASS       gather-check-failed (workStopped)
PASS       gather-failed (workStopped)
PASS       grill-check-failed (workStopped)
PASS       grill-failed (workStopped)
PASS       grill-revised (readyForHuman)
PASS       grill-shaped (readyForHuman)
PASS       identify-check-failed (workStopped)
PASS       identify-failed (workStopped)
PASS       interpret-failed (workStopped)
PASS       interpret-revised (nothingWaiting)
PASS       item-not-found (itemNotFound)
PASS       keep-needs-triage-check-failed (workStopped)
PASS       keep-needs-triage-failed (workStopped)
PASS       list-ready-check-failed (workStopped)
PASS       list-ready-failed (workStopped)
PASS       list-ready-revised (listed)
PASS       listed (listed)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-waiting (nothingWaiting)
PASS       outcome-bug-rejected (wontfix)
PASS       pick-cancelled (cancelled)
PASS       pick-picked-human-brief-needed (readyForHuman)
PASS       publish-for-agent-check-failed (workStopped)
PASS       publish-for-agent-failed (workStopped)
PASS       publish-for-human-check-failed (workStopped)
PASS       publish-for-human-failed (workStopped)
PASS       publish-notes-check-failed (workStopped)
PASS       publish-notes-failed (workStopped)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-check-failed (workStopped)
PASS       recommend-failed (workStopped)
PASS       recommend-wontfix-recommended-human-brief-needed (readyForHuman)
PASS       record-rejection-check-failed (workStopped)
PASS       record-rejection-failed (workStopped)
PASS       record-rejection-revised (wontfix)
PASS       resolve-conflict-conflict-resolved-human-brief-needed (readyForHuman)
PASS       settle-cancelled (cancelled)
PASS       settle-grill-asked-sets-2 (readyForHuman)
PASS       settle-grill-asked-sets (readyForHuman)
PASS       settle-outcome-settled-sets-2 (readyForHuman)
PASS       settle-outcome-settled (readyForHuman)
PASS       setup-needed (setupNeeded)
PASS       start-state-reporter-back-transition-usual-agent-brief-needed (readyForAgent)
PASS       start-state-state-kept-needs-triage (needsTriage)
PASS       start-state-unlabeled-outcome-agent-brief-needed (readyForAgent)
PASS       start-state-unlabeled-outcome-bug-rejected (wontfix)
PASS       start-state-unlabeled-outcome-enhancement-rejected (wontfix)
PASS       start-state-unlabeled-outcome-notes-needed (needsInfo)
PASS       survey-check-failed (workStopped)
PASS       survey-failed (workStopped)
PASS       verify-check-failed (workStopped)
PASS       verify-claim-failed (readyForHuman)
PASS       verify-detail-missing (readyForHuman)
PASS       verify-failed (workStopped)
PASS       verify-revised (readyForHuman)
PASS       wontfix (wontfix)
PASS       work-stopped (workStopped)
  unproved  Triage: 7 of 190 pair(s) no path's trace takes, each on a covering route: Identification/ResolveConflict:reask, Attention/Pick:reask, ConfirmClose:reask, ConfirmMove:reask, Evaluation/Direct:reask, Evaluation/Settle:reask, Evaluation/ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/CloseRejected: enhancementClosed → the end wontfix: sent as wontfix
EVENT   Triage/PublishForAgent: agentReady → the end readyForAgent: sent as readyForAgent
EVENT   Triage/PublishForHuman: humanReady → the end readyForHuman: sent as readyForHuman
EVENT   Triage/PublishNotes: infoAsked → the end needsInfo: sent as needsInfo
EVENT   Triage/Close: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/KeepNeedsTriage: triageKept → the end needsTriage: sent as needsTriage
EVENT   Triage/InterpretFailed: interpretFailed → the end workStopped: sent as workStopped
EVENT   Triage/InterpretCheckFailed: interpretCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/ListReadyFailed: listReadyFailed → the end workStopped: sent as workStopped
EVENT   Triage/ListReadyCheckFailed: listReadyCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/SurveyFailed: surveyFailed → the end workStopped: sent as workStopped
EVENT   Triage/SurveyCheckFailed: surveyCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/IdentifyFailed: identifyFailed → the end workStopped: sent as workStopped
EVENT   Triage/IdentifyCheckFailed: identifyCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/BeginTriageFailed: beginTriageFailed → the end workStopped: sent as workStopped
EVENT   Triage/BeginTriageCheckFailed: beginTriageCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/GatherFailed: gatherFailed → the end workStopped: sent as workStopped
EVENT   Triage/GatherCheckFailed: gatherCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecommendFailed: recommendFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecommendCheckFailed: recommendCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/VerifyFailed: verifyFailed → the end workStopped: sent as workStopped
EVENT   Triage/VerifyCheckFailed: verifyCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/GrillFailed: grillFailed → the end workStopped: sent as workStopped
EVENT   Triage/GrillCheckFailed: grillCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftAgentBriefFailed: draftAgentBriefFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftAgentBriefCheckFailed: draftAgentBriefCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftHumanBriefFailed: draftHumanBriefFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftHumanBriefCheckFailed: draftHumanBriefCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftNotesFailed: draftNotesFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftNotesCheckFailed: draftNotesCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecordRejectionFailed: recordRejectionFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecordRejectionCheckFailed: recordRejectionCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftRejectionFailed: draftRejectionFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftRejectionCheckFailed: draftRejectionCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseRejectedFailed: closeRejectedFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseRejectedCheckFailed: closeRejectedCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftClosingFailed: draftClosingFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftClosingCheckFailed: draftClosingCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftProgressFailed: draftProgressFailed → the end workStopped: sent as workStopped
EVENT   Triage/DraftProgressCheckFailed: draftProgressCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/PublishForAgentFailed: publishForAgentFailed → the end workStopped: sent as workStopped
EVENT   Triage/PublishForAgentCheckFailed: publishForAgentCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/PublishForHumanFailed: publishForHumanFailed → the end workStopped: sent as workStopped
EVENT   Triage/PublishForHumanCheckFailed: publishForHumanCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/PublishNotesFailed: publishNotesFailed → the end workStopped: sent as workStopped
EVENT   Triage/PublishNotesCheckFailed: publishNotesCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseFailed: closeFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseCheckFailed: closeCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/KeepNeedsTriageFailed: keepNeedsTriageFailed → the end workStopped: sent as workStopped
EVENT   Triage/KeepNeedsTriageCheckFailed: keepNeedsTriageCheckFailed → the end workStopped: sent as workStopped
```

## Findings

None is open. The compiler dropped 22 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `settle-outcome-settled` | `readyForHuman` | `Settle` sends `outcomeSettled` back to `Transition` once |
| `grill-shaped` | `readyForHuman` | `Grill` sends `shaped` back to `Settle` twice, the second round with the same answers |
| `answer-grill-grill-answered` | `readyForHuman` | `AnswerGrill` sends `grillAnswered` back to `Grill` twice, the second round with the same answers |
| `confirm-unusual-change-asked` | `readyForHuman` | `ConfirmUnusual` sends `changeAsked` back to `Settle` once |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `Survey` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `verify-revised` | `readyForHuman` | the check sends a malformed answer back once: `Verify`, `DraftHumanBrief` |
| `grill-revised` | `readyForHuman` | the check sends a malformed answer back once: `Grill` |
| `draft-agent-brief-revised` | `readyForAgent` | the check sends a malformed answer back once: `DraftAgentBrief`, `PublishForAgent` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `PublishNotes` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection`, `DraftRejection`, `CloseRejected` |
| `draft-closing-revised` | `wontfix` | the check sends a malformed answer back once: `DraftClosing`, `Close` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `KeepNeedsTriage` |
| `interpret-failed` | `workStopped` | `Interpret` sends `failed` |
| `list-ready-check-failed` | `workStopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `workStopped` | `ListReady` sends `failed` |
| `survey-check-failed` | `workStopped` | `Survey` sends `checkFailed` |
| `survey-failed` | `workStopped` | `Survey` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `identify-check-failed` | `workStopped` | `Identify` sends `checkFailed` |
| `identify-failed` | `workStopped` | `Identify` sends `failed` |
| `begin-triage-check-failed` | `workStopped` | `BeginTriage` sends `checkFailed` |
| `begin-triage-failed` | `workStopped` | `BeginTriage` sends `failed` |
| `gather-check-failed` | `workStopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `workStopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `workStopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `workStopped` | `Recommend` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-claim-failed` | `readyForHuman` | `Verify` sends `claimFailed` |
| `verify-detail-missing` | `readyForHuman` | `Verify` sends `detailMissing` |
| `verify-check-failed` | `workStopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `workStopped` | `Verify` sends `failed` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `grill-check-failed` | `workStopped` | `Grill` sends `checkFailed` |
| `grill-failed` | `workStopped` | `Grill` sends `failed` |
| `answer-grill-cancelled` | `cancelled` | `AnswerGrill` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `confirm-close-cancelled` | `cancelled` | `ConfirmClose` sends `cancelled`, declined |
| `outcome-bug-rejected` | `wontfix` | `Outcome` sends `bugRejected` |
| `draft-agent-brief-check-failed` | `workStopped` | `DraftAgentBrief` sends `checkFailed` |
| `draft-agent-brief-failed` | `workStopped` | `DraftAgentBrief` sends `failed` |
| `draft-human-brief-check-failed` | `workStopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `workStopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `workStopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `workStopped` | `DraftNotes` sends `failed` |
| `record-rejection-check-failed` | `workStopped` | `RecordRejection` sends `checkFailed` |
| `record-rejection-failed` | `workStopped` | `RecordRejection` sends `failed` |
| `draft-rejection-check-failed` | `workStopped` | `DraftRejection` sends `checkFailed` |
| `draft-rejection-failed` | `workStopped` | `DraftRejection` sends `failed` |
| `close-rejected-check-failed` | `workStopped` | `CloseRejected` sends `checkFailed` |
| `close-rejected-failed` | `workStopped` | `CloseRejected` sends `failed` |
| `draft-closing-check-failed` | `workStopped` | `DraftClosing` sends `checkFailed` |
| `draft-closing-failed` | `workStopped` | `DraftClosing` sends `failed` |
| `draft-progress-check-failed` | `workStopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `workStopped` | `DraftProgress` sends `failed` |
| `publish-for-agent-check-failed` | `workStopped` | `PublishForAgent` sends `checkFailed` |
| `publish-for-agent-failed` | `workStopped` | `PublishForAgent` sends `failed` |
| `publish-for-human-check-failed` | `workStopped` | `PublishForHuman` sends `checkFailed` |
| `publish-for-human-failed` | `workStopped` | `PublishForHuman` sends `failed` |
| `publish-notes-check-failed` | `workStopped` | `PublishNotes` sends `checkFailed` |
| `publish-notes-failed` | `workStopped` | `PublishNotes` sends `failed` |
| `close-check-failed` | `workStopped` | `Close` sends `checkFailed` |
| `close-failed` | `workStopped` | `Close` sends `failed` |
| `keep-needs-triage-check-failed` | `workStopped` | `KeepNeedsTriage` sends `checkFailed` |
| `keep-needs-triage-failed` | `workStopped` | `KeepNeedsTriage` sends `failed` |
| `direct-verify-asked-sets-2` | `readyForHuman` | `Direct` sets `directionNote` where not `has(answer.note)` |
| `settle-outcome-settled-sets-2` | `readyForHuman` | `Settle` sets `directionNote` where not `has(answer.note)`, `wontfixWhy` where not `vars.alreadyImplemented` |
| `settle-grill-asked-sets` | `readyForHuman` | `Settle` sets `directionNote` where `has(answer.note)` |
| `settle-grill-asked-sets-2` | `readyForHuman` | `Settle` sets `directionNote` where not `has(answer.note)` |
| `confirm-move-move-confirmed-sets` | `readyForAgent` | `ConfirmMove` sets `directionNote` where `has(answer.note)` |
| `confirm-move-move-confirmed-sets-2` | `readyForAgent` | `ConfirmMove` sets `directionNote` where not `has(answer.note)` |
| `confirm-close-close-confirmed-sets` | `wontfix` | `ConfirmClose` sets `directionNote` where `has(answer.note)` |
| `confirm-close-close-confirmed-sets-2` | `wontfix` | `ConfirmClose` sets `directionNote` where not `has(answer.note)` |
| `start-state-unlabeled-outcome-agent-brief-needed` | `readyForAgent` | `StartState` sends `unlabeled`, then `Outcome` sends `agentBriefNeeded` |
| `start-state-unlabeled-outcome-notes-needed` | `needsInfo` | `StartState` sends `unlabeled`, then `Outcome` sends `notesNeeded` |
| `start-state-unlabeled-outcome-bug-rejected` | `wontfix` | `StartState` sends `unlabeled`, then `Outcome` sends `bugRejected` |
| `start-state-unlabeled-outcome-enhancement-rejected` | `wontfix` | `StartState` sends `unlabeled`, then `Outcome` sends `enhancementRejected` |
| `start-state-state-kept-needs-triage` | `needsTriage` | `StartState` sends `stateKept`, then the end `needsTriage` |
| `pick-picked-human-brief-needed` | `readyForHuman` | `Pick` sends `picked` back to `Identify` once; there `Outcome` sends `humanBriefNeeded` |
| `resolve-conflict-conflict-resolved-human-brief-needed` | `readyForHuman` | `ResolveConflict` sends `conflictResolved` back to `StartState` once; there `Outcome` sends `humanBriefNeeded` |
| `recommend-wontfix-recommended-human-brief-needed` | `readyForHuman` | `Recommend` sends `wontfixRecommended`; there `Outcome` sends `humanBriefNeeded` |
| `direct-outcome-settled-sets-2-human-brief-needed` | `readyForHuman` | `Direct` sets `directionNote` where not `has(answer.note)`, `wontfixWhy` where not `vars.alreadyImplemented`; there `Outcome` sends `humanBriefNeeded` |
| `start-state-reporter-back-transition-usual-agent-brief-needed` | `readyForAgent` | `StartState` sends `reporterBack`, then `Transition` sends `usual`; there `Outcome` sends `agentBriefNeeded` |
| `as-given` | `readyForAgent` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `answer-grill-grill-answered-asked-again` | `readyForHuman` | `AnswerGrill` sends `grillAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerGrill` (speculative) |

Notes:
- no writer of withComment before it is read
- no writer of wontfixWhy before it is read
- path transition-usual dropped: not realizable by the generated data (Outcome sends agentBriefNeeded, not agentRoleOnly)
- path confirm-unusual-unusual-confirmed dropped: not realizable by the generated data (Outcome sends agentBriefNeeded, not agentRoleOnly)
- path identify-revised dropped: not realizable by the generated data (Outcome sends humanBriefNeeded, not humanRoleOnly)
- path begin-triage-revised dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path start-state-reporter-back dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path direct-outcome-settled-sets dropped: not realizable by the generated data (Recommend sends revise, not recommended)
- path settle-outcome-settled-sets dropped: not realizable by the generated data (Recommend sends revise, not recommended)
- path start-state-unlabeled-transition-usual dropped: not realizable by the generated data (Outcome sends agentBriefNeeded, not agentRoleOnly)
- path start-state-unlabeled-transition-unusual dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path start-state-reporter-back-transition-unusual dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path start-state-unlabeled-outcome-human-brief-needed dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path start-state-unlabeled-outcome-info-role-only dropped: not realizable by the generated data (Outcome sends notesNeeded, not infoRoleOnly)
- path start-state-unlabeled-outcome-implemented dropped: not realizable by the generated data (Outcome sends bugRejected, not implemented)
- path start-state-unlabeled-outcome-progress-kept dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path start-state-reporter-back-needs-info dropped: not realizable by the generated data (Outcome sends notesNeeded, not infoRoleOnly)
- path start-state-reporter-back-wontfix dropped: not realizable by the generated data (Outcome sends bugRejected, not implemented)
- path start-state-reporter-back-needs-triage dropped: not realizable by the generated data (BeginTriage sends revise, not triageBegun)
- path start-state-state-kept-needs-info dropped: not realizable by the generated data (Outcome sends notesNeeded, not infoRoleOnly)
- path start-state-state-kept-wontfix dropped: not realizable by the generated data (Outcome sends bugRejected, not implemented)
- path transition-usual-ready-for-human dropped: not realizable by the generated data (Outcome sends humanBriefNeeded, not humanRoleOnly)
- path transition-unusual-needs-info dropped: not realizable by the generated data (Outcome sends notesNeeded, not infoRoleOnly)
- path transition-unusual-wontfix dropped: not realizable by the generated data (Outcome sends bugRejected, not implemented)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `begin-label` | When triage of an unlabeled item begins (or of a needs-info item whose reporter replied), is needs-triage set on the tracker at once, before the maintainer gives direction? | Yes, set needs-triage at once, both for an unlabeled item and for a needs-info item whose reporter has replied (replacing needs-info), so the tracker shows evaluation is in progress. A quick state override goes straight to the role the maintainer names, without this step. | fact | StartState sends unlabeled and reporterBack to BeginTriage, and a direct move to ConfirmMove or ConfirmClose |
| `agent-failure:Triage.steps[ListReady,Survey,Identify,BeginTriage,Gather,Verify,DraftAgentBrief,DraftHumanBrief,DraftNotes,RecordRejection,CloseRejected,DraftClosing,DraftProgress,PublishForAgent,PublishForHuman,PublishNotes,Close,KeepNeedsTriage].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? | Ending the run as failed is acceptable for every listed step, with no rollback and no separate hand-off. The failure message should name the step and say what had already been done (label changed, comment posted, .out-of-scope file written, drafted text not yet posted), so the maintainer can finish or re-run without posting twice. A claim that will not reproduce, or has too little detail, is a normal Verify result (failed or insufficient detail), not a step failure. | assume | every agent step routes failed and checkFailed to the end workStopped; its failures set failureReport from the step's name, the reason and progress; Verify's claimFailed and detailMissing go to Settle |
| `after-verification` | Who settles the outcome, and whether to grill, once the claim is verified? | The maintainer, shown the verification result, settles the outcome and whether to grill. The agent may recommend, but the text has the maintainer direct the triage ("Wait for direction"), and a verification can change what they would choose. | fact | Settle, a form of the maintainer showing verification.md |
| `skip-verification` | May the maintainer have an outcome applied without the claim being verified? | Yes, on any outcome, when the maintainer explicitly asks for it. The text says "The maintainer can override at any time" and, for a quick state override, "trust them and apply the role directly". Without such an instruction, verification happens as usual. | fact | Direct: verify comes first, apply is the maintainer's explicit choice; ConfirmMove and ConfirmClose skip verification |
| `who-is-grilled` | Who answers the grilling questions? | The maintainer, in the session. This is practice more than explicit text: grilling is an interactive interview of the person running triage, while questions for the reporter go on the tracker as needs-info triage notes. | fact | AnswerGrill, a form of the maintainer; DraftNotes holds the questions to the reporter |
| `tracker-down` | What happens when the issue tracker cannot be reached? | The run ends, says the tracker could not be reached and what had already been done, and the maintainer starts it again. A brief retry of a transient error is fine, but not open-ended retrying. This is practice; the text is silent. | fact | the tracker role's failure, the end workStopped with failureReport, and the briefs of the steps changing the tracker |

## Outside systems and their fakes

- tracker: The project issue tracker, holding the issues, the pull requests, their labels and comments. A call failing for a passing reason is retried briefly, never open-endedly. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- The maintainer overrides the state at each form of the run, not while an agent works: A person can only act where the run waits; a later request moves the item directly. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- On a direct move, the maintainer says in the confirmation whether the state's comment is written, for every state but wontfix: The source asks it for ready-for-agent and lists a comment among what is confirmed; a wontfix's comment is always due. (source: "ask whether they want to write an agent brief")
- An unusual transition is one the source's list of transitions does not name: The source gives no other measure. (source: "flag transitions that look unusual and ask before proceeding")
- The config, the label mapping and the two reference documents are files in the repository, at paths given as parameters: The source links them without giving their place. (source: "The mapping should have been provided to you.")

## Out of scope

- The reporter's reply is not awaited in the run: needs-info ends the run; a later run finds the reply and returns the item to needs-triage. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- Issues posted during triage: The source describes only comments; no step of it posts a new issue, so the disclaimer is held on comments. (source: "Every comment or issue posted to the issue tracker during triage")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `moveAsked`, `attentionAsked`, `readyAsked`, `mappingMissing`, `notUnderstood` |
| `Triage/ListReady` | triager | small | low | `listed` |
| `Triage/Survey` | triager | normal | medium | `surveyed`, `nothingWaiting` |
| `Triage/Identify` | triager | small | low | `identified`, `statesConflict`, `itemNotFound` |
| `Triage/BeginTriage` | triager | small | low | `triageBegun` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended`, `wontfixRecommended` |
| `Triage/Verify` | triager | normal | medium | `claimConfirmed`, `claimFailed`, `detailMissing` |
| `Triage/Grill` | triager | big | high | `questionsAsked`, `shaped` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `agentBriefDrafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/DraftRejection` | triager | small | low | `rejectionDrafted` |
| `Triage/CloseRejected` | triager | small | low | `enhancementClosed` |
| `Triage/DraftClosing` | triager | normal | medium | `closingDrafted` |
| `Triage/DraftProgress` | triager | small | low | `progressDrafted` |
| `Triage/PublishForAgent` | triager | small | low | `agentReady` |
| `Triage/PublishForHuman` | triager | small | low | `humanReady` |
| `Triage/PublishNotes` | triager | small | low | `infoAsked` |
| `Triage/Close` | triager | small | low | `itemClosed` |
| `Triage/KeepNeedsTriage` | triager | small | low | `triageKept` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4438 lines of JSON; 1 process(es), 77 leaves (22 agent), 83 states with composites;
- library: 145 generated files, 29868 lines; 98 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (labelMapping, repository, request)
  Triage_agent-->>Triage: Interpret_rounds, itemNumber, mode, notice, targetState
  Note over Triage: Identification
  Triage->>Triage_agent: Identify (itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: Identify_rounds, category, currentState, itemKind, itemTitle, progress, reporter, reporterReplied, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: BeginTriage (itemKind, itemNumber, labelMapping, progress, repository, trackerConfig)
  Triage_agent-->>Triage: BeginTriage_rounds, currentState, progress
  Note over Triage: again: StartState —reporterBack→ BeginTriage
  Note over Triage: again: ResolveConflict —conflictResolved→ StartState
  Note over Triage: Attention
  Triage->>Triage_agent: Survey (attention.md, labelMapping, repository, sentSurvey, trackerConfig)
  Triage_agent-->>Triage: attention.md, Survey_rounds, sentSurvey, waitingCount
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ListReady (list.md, labelMapping, repository, request, sentListReady, trackerConfig)
  Triage_agent-->>Triage: list.md, ListReady_rounds, sentListReady
  Triage->>role_maintainer: ConfirmClose: asks confirmClose
  role_maintainer-->>Triage: answers confirmClose
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Note over Triage: Evaluation
  Triage->>Triage_agent: Gather (context.md, itemKind, itemNumber, repository, sentGather, trackerConfig)
  Triage_agent-->>Triage: context.md, Gather_rounds, alreadyImplemented, sentGather
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, alreadyImplemented, category, currentState, itemKind, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState, sentRecommend
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context.md, verification.md, category, directionNote, itemKind, itemNumber, repository, sentVerify, trackerConfig)
  Triage_agent-->>Triage: verification.md, Verify_rounds, claim, sentVerify
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: Grilling
  Triage->>Triage_agent: Grill (context.md, grilling.md, verification.md, directionNote, grillAnswers, grillQuestions, progress, repository, sentGrill)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, grillQuestions, progress, sentGrill
  Triage->>role_maintainer: AnswerGrill: asks answerGrill
  role_maintainer-->>Triage: answers answerGrill
  Note over Triage: again: AnswerGrill —grillAnswered→ Grill
  Note over Triage: again: Recommend —wontfixRecommended→ Direct
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: Settle —outcomeSettled→ Transition
  Note over Triage: again: ConfirmUnusual —changeAsked→ Settle
  Note over Triage: again: Grilling —shaped→ Settle
  Note over Triage: ApplyOutcome
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, grilling.md, verification.md, briefGuide, category, directionNote, disclaimer, itemKind, itemNumber, progress, repository, sentDraftAgentBrief, trackerConfig)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds, progress, sentDraftAgentBrief, sentDraftClosing, sentDraftHumanBrief, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: PublishForAgent (comment.md, category, itemKind, itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: PublishForAgent_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, verification.md, briefGuide, category, directionNote, disclaimer, itemKind, itemNumber, progress, repository, sentDraftHumanBrief, trackerConfig)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, notDelegable, progress, sentDraftAgentBrief, sentDraftClosing, sentDraftHumanBrief, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: PublishForHuman (comment.md, category, itemKind, itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: PublishForHuman_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, verification.md, directionNote, disclaimer, itemKind, itemNumber, progress, reporter, repository, sentDraftNotes, trackerConfig)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, progress, sentDraftAgentBrief, sentDraftClosing, sentDraftHumanBrief, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: PublishNotes (comment.md, category, itemKind, itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: PublishNotes_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: DraftClosing (comment.md, context.md, verification.md, category, directionNote, disclaimer, itemKind, itemNumber, progress, repository, sentDraftClosing, trackerConfig, wontfixWhy)
  Triage_agent-->>Triage: comment.md, DraftClosing_rounds, progress, sentDraftAgentBrief, sentDraftClosing, sentDraftHumanBrief, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: RecordRejection (context.md, grilling.md, directionNote, itemNumber, itemTitle, outOfScopeGuide, progress, repository, trackerConfig)
  Triage_agent-->>Triage: RecordRejection_rounds, outOfScopeFile, progress
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, verification.md, directionNote, disclaimer, itemNumber, progress, repository, sentDraftProgress, trackerConfig)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, progress, sentDraftAgentBrief, sentDraftClosing, sentDraftHumanBrief, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: KeepNeedsTriage (comment.md, category, itemKind, itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: KeepNeedsTriage_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: Close (comment.md, category, itemKind, itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: Close_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: DraftRejection (comment.md, directionNote, disclaimer, itemKind, itemNumber, outOfScopeFile, progress, repository, sentDraftRejection)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds, progress, sentDraftAgentBrief, sentDraftClosing, sentDraftHumanBrief, sentDraftNotes, sentDraftProgress, sentDraftRejection
  Triage->>Triage_agent: CloseRejected (comment.md, category, itemKind, itemNumber, labelMapping, repository, trackerConfig)
  Triage_agent-->>Triage: CloseRejected_rounds, appliedCategory, appliedState, closed, commentUrl
  Note over Triage: again: Outcome —bugRejected→ DraftClosing
  Note over Triage: again: DraftAgentBrief —agentBriefDrafted→ PublishForAgent
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ PublishForHuman
  Note over Triage: again: DraftNotes —notesDrafted→ PublishNotes
  Note over Triage: again: DraftProgress —progressDrafted→ KeepNeedsTriage
  Note over Triage: again: Interpret —moveAsked→ Identification
  Note over Triage: again: Identification —triageBegun→ Evaluation
  Note over Triage: again: Attention —picked→ Identification
  Note over Triage: again: ConfirmMove —moveConfirmed→ ApplyOutcome
  Note over Triage: again: Evaluation —stateUnchanged→ ApplyOutcome
  Note over Triage: again: Evaluation —usual→ ApplyOutcome
  Note over Triage: again: Evaluation —unusualConfirmed→ ApplyOutcome
```

