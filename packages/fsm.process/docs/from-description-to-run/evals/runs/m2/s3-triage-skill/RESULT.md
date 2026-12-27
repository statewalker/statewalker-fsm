# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3454 lines) into 164 files (28109 lines). 117 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 170 pairs, 72 covering routes; 25 ms)
cases: ok (42 table leaves, 12825 cases, 78 from cases.json; 936 ms)
  paths-needed: 26 crossings, 26 covered, 0 no path checks; keep 3 of 118 paths: answer-round-cancelled, apply-ready-for-agent-check-failed, real-as-given
  branches: 18 decision branches, 18 taken by a path
PASS       answer-round-cancelled (cancelled)
PASS       answer-round-round-answered-asked-again (readyForAgent)
PASS       answer-round-round-answered (readyForAgent)
PASS       apply-needs-info-check-failed (handedOver)
PASS       apply-needs-info-failed (handedOver)
PASS       apply-needs-info-tracker-refused (handedOver)
PASS       apply-needs-triage-check-failed (handedOver)
PASS       apply-needs-triage-failed (handedOver)
PASS       apply-needs-triage-tracker-refused (handedOver)
PASS       apply-ready-for-agent-check-failed (handedOver)
PASS       apply-ready-for-agent-failed (handedOver)
PASS       apply-ready-for-agent-tracker-refused (handedOver)
PASS       apply-ready-for-human-check-failed (handedOver)
PASS       apply-ready-for-human-failed (handedOver)
PASS       apply-ready-for-human-tracker-refused (handedOver)
PASS       apply-role-check-failed (handedOver)
PASS       apply-role-failed (handedOver)
PASS       apply-role-revised (readyForAgent)
PASS       apply-role-tracker-refused (handedOver)
PASS       as-given (wontfix)
PASS       ask-brief-cancelled (cancelled)
PASS       cancelled (cancelled)
PASS       close-check-failed (handedOver)
PASS       close-failed (handedOver)
PASS       close-tracker-refused (handedOver)
PASS       confirm-close-cancelled (cancelled)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-role-cancelled (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-transition-confirmed (wontfix)
PASS       confirm-unusual-transition-refused (readyForAgent)
PASS       direct-cancelled (cancelled)
PASS       direct-wontfix-directed-sets (wontfix)
PASS       draft-agent-brief-check-failed (handedOver)
PASS       draft-agent-brief-failed (handedOver)
PASS       draft-decline-check-failed (handedOver)
PASS       draft-decline-failed (handedOver)
PASS       draft-decline-revised (wontfix)
PASS       draft-human-brief-check-failed (handedOver)
PASS       draft-human-brief-failed (handedOver)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-notes-check-failed (handedOver)
PASS       draft-notes-failed (handedOver)
PASS       draft-notes-revised (needsInfo)
PASS       draft-pointer-check-failed (handedOver)
PASS       draft-pointer-failed (handedOver)
PASS       draft-progress-check-failed (handedOver)
PASS       draft-progress-failed (handedOver)
PASS       draft-progress-no-progress (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       draft-rejection-check-failed (handedOver)
PASS       draft-rejection-failed (handedOver)
PASS       draft-rejection-revised (wontfix)
PASS       gather-check-failed (unreachable)
PASS       gather-failed (unreachable)
PASS       grill-round-check-failed (handedOver)
PASS       grill-round-failed (handedOver)
PASS       grill-round-grilled (readyForAgent)
PASS       grill-round-revised (readyForAgent)
PASS       handed-over (handedOver)
PASS       interpret-check-failed (unreachable)
PASS       interpret-failed (unreachable)
PASS       interpret-revised (shown)
PASS       list-attention-check-failed (unreachable)
PASS       list-attention-failed (unreachable)
PASS       list-attention-revised (wontfix)
PASS       list-attention-unreachable (unreachable)
PASS       list-items-check-failed (unreachable)
PASS       list-items-failed (unreachable)
PASS       list-items-nothing-found (nothingFound)
PASS       list-items-unreachable (unreachable)
PASS       mark-in-triage-check-failed (unreachable)
PASS       mark-in-triage-failed (unreachable)
PASS       mark-in-triage-revised (wontfix)
PASS       mark-in-triage-unreachable (unreachable)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-found (nothingFound)
PASS       pick-picked (wontfix)
PASS       read-item-check-failed (unreachable)
PASS       read-item-failed (unreachable)
PASS       read-item-unreachable (unreachable)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-check-failed (unreachable)
PASS       recommend-failed (unreachable)
PASS       record-rejection-check-failed (handedOver)
PASS       record-rejection-failed (handedOver)
PASS       record-rejection-rejection-recorded (wontfix)
PASS       request-kind-unlabeled-triage-needs-info (needsInfo)
PASS       request-kind-unlabeled-triage-needs-triage (needsTriage)
PASS       request-kind-unlabeled-triage-ready-for-agent (readyForAgent)
PASS       request-kind-unlabeled-triage-ready-for-human (readyForHuman)
PASS       resolve-conflict-cancelled (cancelled)
PASS       settle-cancelled (cancelled)
PASS       settle-grill-wanted-sets-2 (readyForAgent)
PASS       settle-grill-wanted-sets (readyForAgent)
PASS       settle-settled-2 (wontfix)
PASS       settle-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       shown (shown)
PASS       state-roles-states-conflict-needs-info (needsInfo)
PASS       state-roles-states-conflict-needs-triage (needsTriage)
PASS       state-roles-states-conflict-ready-for-agent (readyForAgent)
PASS       state-roles-states-conflict-ready-for-human (readyForHuman)
PASS       state-roles-states-conflict (wontfix)
PASS       transition-transition-unusual-outcome-for-human (readyForHuman)
PASS       transition-transition-unusual-outcome-info-needed (needsInfo)
PASS       transition-transition-unusual-outcome-still-in-triage (needsTriage)
PASS       unreachable (unreachable)
PASS       verify-check-failed (handedOver)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-detail-missing (readyForAgent)
PASS       verify-failed (handedOver)
PASS       verify-revised (readyForAgent)
PASS       wontfix (wontfix)
  unproved  Triage: 9 of 170 pair(s) no path's trace takes, each on a covering route: Pick:reask, ResolveConflict:reask, AskBrief:reask, ConfirmClose:reask, ConfirmMove:reask, ConfirmRole:reask, Evaluate/Direct:reask, ConfirmUnusual:reask, Settle:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/ApplyOutcome: dissolved into its parent: it shares 4 cell(s) inside while 10 cross it (a composite groups states that share cells)
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Interpret: trackerRefused → the end unreachable: sent as unreachable
EVENT   Triage/ListAttention: trackerRefused → the end unreachable: sent as unreachable
EVENT   Triage/ListItems: trackerRefused → the end unreachable: sent as unreachable
EVENT   Triage/ReadItem: trackerRefused → the end unreachable: sent as unreachable
EVENT   Triage/MarkInTriage: trackerRefused → the end unreachable: sent as unreachable
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `shown` | `shown` | the shortest route to the end `shown` |
| `nothing-found` | `nothingFound` | the shortest route to the end `nothingFound` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `unreachable` | `unreachable` | the shortest route to the end `unreachable` |
| `handed-over` | `handedOver` | the shortest route to the end `handedOver` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `mark-in-triage-check-failed` | `unreachable` | `MarkInTriage` sends `checkFailed` back to `EndUnreachable` once |
| `mark-in-triage-failed` | `unreachable` | `MarkInTriage` sends `failed` back to `EndUnreachable` once |
| `settle-settled` | `readyForAgent` | `Settle` sends `settled` back to `Transition` once |
| `grill-round-grilled` | `readyForAgent` | `GrillRound` sends `grilled` back to `Settle` twice, the second round with the same answers |
| `grill-round-check-failed` | `handedOver` | `GrillRound` sends `checkFailed` back to `HandOver` once |
| `grill-round-failed` | `handedOver` | `GrillRound` sends `failed` back to `HandOver` once |
| `answer-round-round-answered` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `GrillRound` twice, the second round with the same answers |
| `confirm-unusual-transition-confirmed` | `wontfix` | `ConfirmUnusual` sends `transitionConfirmed` back to `Outcome` once |
| `apply-ready-for-agent-tracker-refused` | `handedOver` | `ApplyReadyForAgent` sends `trackerRefused` back to `HandOver` once |
| `apply-ready-for-agent-check-failed` | `handedOver` | `ApplyReadyForAgent` sends `checkFailed` back to `HandOver` once |
| `apply-ready-for-agent-failed` | `handedOver` | `ApplyReadyForAgent` sends `failed` back to `HandOver` once |
| `apply-ready-for-human-tracker-refused` | `handedOver` | `ApplyReadyForHuman` sends `trackerRefused` back to `HandOver` once |
| `apply-ready-for-human-check-failed` | `handedOver` | `ApplyReadyForHuman` sends `checkFailed` back to `HandOver` once |
| `apply-ready-for-human-failed` | `handedOver` | `ApplyReadyForHuman` sends `failed` back to `HandOver` once |
| `apply-needs-info-tracker-refused` | `handedOver` | `ApplyNeedsInfo` sends `trackerRefused` back to `HandOver` once |
| `apply-needs-info-check-failed` | `handedOver` | `ApplyNeedsInfo` sends `checkFailed` back to `HandOver` once |
| `apply-needs-info-failed` | `handedOver` | `ApplyNeedsInfo` sends `failed` back to `HandOver` once |
| `record-rejection-rejection-recorded` | `wontfix` | `RecordRejection` sends `rejectionRecorded` back to `Close` once |
| `record-rejection-check-failed` | `handedOver` | `RecordRejection` sends `checkFailed` back to `HandOver` once |
| `record-rejection-failed` | `handedOver` | `RecordRejection` sends `failed` back to `HandOver` once |
| `close-tracker-refused` | `handedOver` | `Close` sends `trackerRefused` back to `HandOver` once |
| `close-check-failed` | `handedOver` | `Close` sends `checkFailed` back to `HandOver` once |
| `close-failed` | `handedOver` | `Close` sends `failed` back to `HandOver` once |
| `apply-needs-triage-tracker-refused` | `handedOver` | `ApplyNeedsTriage` sends `trackerRefused` back to `HandOver` once |
| `apply-needs-triage-check-failed` | `handedOver` | `ApplyNeedsTriage` sends `checkFailed` back to `HandOver` once |
| `apply-needs-triage-failed` | `handedOver` | `ApplyNeedsTriage` sends `failed` back to `HandOver` once |
| `interpret-revised` | `shown` | the check sends a malformed answer back once: `Interpret`, `ListItems` |
| `list-attention-revised` | `wontfix` | the check sends a malformed answer back once: `ListAttention`, `ReadItem`, `Gather`, `Recommend`, `DraftPointer`, `Close` |
| `mark-in-triage-revised` | `wontfix` | the check sends a malformed answer back once: `MarkInTriage` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `DraftAgentBrief`, `ApplyReadyForAgent` |
| `grill-round-revised` | `readyForAgent` | the check sends a malformed answer back once: `GrillRound` |
| `apply-role-revised` | `readyForAgent` | the check sends a malformed answer back once: `ApplyRole` |
| `draft-human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `DraftHumanBrief`, `ApplyReadyForHuman` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `ApplyNeedsInfo` |
| `draft-decline-revised` | `wontfix` | the check sends a malformed answer back once: `DraftDecline` |
| `draft-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftRejection`, `RecordRejection` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `ApplyNeedsTriage` |
| `interpret-check-failed` | `unreachable` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `unreachable` | `Interpret` sends `failed` |
| `list-attention-unreachable` | `unreachable` | `ListAttention` sends `unreachable` |
| `list-attention-check-failed` | `unreachable` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `unreachable` | `ListAttention` sends `failed` |
| `list-items-nothing-found` | `nothingFound` | `ListItems` sends `nothingFound` |
| `list-items-unreachable` | `unreachable` | `ListItems` sends `unreachable` |
| `list-items-check-failed` | `unreachable` | `ListItems` sends `checkFailed` |
| `list-items-failed` | `unreachable` | `ListItems` sends `failed` |
| `read-item-unreachable` | `unreachable` | `ReadItem` sends `unreachable` |
| `read-item-check-failed` | `unreachable` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `unreachable` | `ReadItem` sends `failed` |
| `state-roles-states-conflict` | `wontfix` | `StateRoles` sends `statesConflict` |
| `resolve-conflict-cancelled` | `cancelled` | `ResolveConflict` sends `cancelled`, declined |
| `mark-in-triage-unreachable` | `unreachable` | `MarkInTriage` sends `unreachable` |
| `gather-check-failed` | `unreachable` | `Gather` sends `checkFailed` |
| `gather-failed` | `unreachable` | `Gather` sends `failed` |
| `recommend-check-failed` | `unreachable` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `unreachable` | `Recommend` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-detail-missing` | `readyForAgent` | `Verify` sends `detailMissing` |
| `verify-check-failed` | `handedOver` | `Verify` sends `checkFailed` |
| `verify-failed` | `handedOver` | `Verify` sends `failed` |
| `settle-settled-2` | `wontfix` | `Settle` sends `settled` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `confirm-unusual-transition-refused` | `readyForAgent` | `ConfirmUnusual` sends `transitionRefused` |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled`, declined |
| `confirm-role-cancelled` | `cancelled` | `ConfirmRole` sends `cancelled`, declined |
| `apply-role-tracker-refused` | `handedOver` | `ApplyRole` sends `trackerRefused` |
| `apply-role-check-failed` | `handedOver` | `ApplyRole` sends `checkFailed` |
| `apply-role-failed` | `handedOver` | `ApplyRole` sends `failed` |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `confirm-close-cancelled` | `cancelled` | `ConfirmClose` sends `cancelled`, declined |
| `draft-agent-brief-check-failed` | `handedOver` | `DraftAgentBrief` sends `checkFailed` |
| `draft-agent-brief-failed` | `handedOver` | `DraftAgentBrief` sends `failed` |
| `draft-human-brief-check-failed` | `handedOver` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `handedOver` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `handedOver` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `handedOver` | `DraftNotes` sends `failed` |
| `draft-pointer-check-failed` | `handedOver` | `DraftPointer` sends `checkFailed` |
| `draft-pointer-failed` | `handedOver` | `DraftPointer` sends `failed` |
| `draft-decline-check-failed` | `handedOver` | `DraftDecline` sends `checkFailed` |
| `draft-decline-failed` | `handedOver` | `DraftDecline` sends `failed` |
| `draft-rejection-check-failed` | `handedOver` | `DraftRejection` sends `checkFailed` |
| `draft-rejection-failed` | `handedOver` | `DraftRejection` sends `failed` |
| `draft-progress-no-progress` | `needsTriage` | `DraftProgress` sends `noProgress` |
| `draft-progress-check-failed` | `handedOver` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `handedOver` | `DraftProgress` sends `failed` |
| `direct-wontfix-directed-sets` | `wontfix` | `Direct` sets `direction` by the then side of `has(answer.direction)` |
| `settle-grill-wanted-sets` | `readyForAgent` | `Settle` sets `direction` by the then side of `has(answer.direction)` |
| `settle-grill-wanted-sets-2` | `readyForAgent` | `Settle` sets `direction` by the else side of `has(answer.direction)` |
| `transition-transition-unusual-outcome-for-human` | `readyForHuman` | `Transition` sends `transitionUnusual`, then `Outcome` sends `forHuman` |
| `transition-transition-unusual-outcome-info-needed` | `needsInfo` | `Transition` sends `transitionUnusual`, then `Outcome` sends `infoNeeded` |
| `transition-transition-unusual-outcome-still-in-triage` | `needsTriage` | `Transition` sends `transitionUnusual`, then `Outcome` sends `stillInTriage` |
| `state-roles-states-conflict-ready-for-agent` | `readyForAgent` | `StateRoles` sends `statesConflict`, then the end `readyForAgent` |
| `state-roles-states-conflict-ready-for-human` | `readyForHuman` | `StateRoles` sends `statesConflict`, then the end `readyForHuman` |
| `state-roles-states-conflict-needs-info` | `needsInfo` | `StateRoles` sends `statesConflict`, then the end `needsInfo` |
| `state-roles-states-conflict-needs-triage` | `needsTriage` | `StateRoles` sends `statesConflict`, then the end `needsTriage` |
| `request-kind-unlabeled-triage-ready-for-agent` | `readyForAgent` | `RequestKind` sends `unlabeledTriage`, then the end `readyForAgent` |
| `request-kind-unlabeled-triage-ready-for-human` | `readyForHuman` | `RequestKind` sends `unlabeledTriage`, then the end `readyForHuman` |
| `request-kind-unlabeled-triage-needs-info` | `needsInfo` | `RequestKind` sends `unlabeledTriage`, then the end `needsInfo` |
| `request-kind-unlabeled-triage-needs-triage` | `needsTriage` | `RequestKind` sends `unlabeledTriage`, then the end `needsTriage` |
| `as-given` | `wontfix` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `answer-round-round-answered-asked-again` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `GrillRound` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerRound` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `finalState` | Who settles the final state once the claim is verified and the request grilled? | The maintainer, shown the findings. The text's 'Wait for direction' comes before verification and grilling, which can change the picture, and the state is the maintainer's call ('The maintainer can override at any time'). If the findings bear out the direction already given, a simple confirmation is enough. | assume | Settle: the maintainer, shown verification.md and grillNotes.md, confirms the pre-filled direction or changes it. |
| `agent-failure:Triage.steps[Interpret,ListAttention,ListItems,ReadItem,Gather,Verify,GrillRound,ApplyRole,DraftAgentBrief,ApplyReadyForAgent,DraftHumanBrief,ApplyReadyForHuman,DraftNotes,ApplyNeedsInfo,DraftPointer,DraftDecline,DraftRejection,RecordRejection,Close,DraftProgress,ApplyNeedsTriage].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Interpret (after acting on repository, tracker); ListAttention (after acting on tracker, repository); ListItems (after acting on tracker, repository); ReadItem (after acting on tracker, repository); Gather (after acting on repository); Verify (after acting on repository, tracker); … | Ending failed is right for all of them, provided the failure report keeps what was done. Nothing is rolled back. For Interpret, ListAttention, ListItems, ReadItem and Gather, a plain failure saying which step failed is enough, since the maintainer can just ask again. For Verify, GrillRound and every later step, the report also hands the maintainer the findings and decisions so far, any drafted text, and what was already changed (labels, comments, .out-of-scope/, GLOSSARY.md/ADRs, closure) and what was not. This is practice, in the spirit of 'so the work isn't lost'. A claim that cannot be reproduced is not a step failure: it is reported as 'failed' or 'insufficient detail'. | assume | next.failed and next.checkFailed: Interpret to Gather end unreachable; Verify, GrillRound and every later step go to HandOver and end handedOver. |
| `grillNeeded` | Who decides whether the request needs grilling? | The maintainer, shown the verification. Grilling takes the maintainer's own time and decisions, so they should choose it; the triager may recommend for or against. | assume | Settle: the maintainer chooses grill or apply; Verify recommends for or against under ## Grilling. |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may cancel while the run waits at Pick too, and it ends cancelled. Nothing is in progress there beyond a read-only listing, so there is nothing to keep or undo. At any other point, what was already posted or applied stays and is not rolled back. | assume | Pick: closing the form ends cancelled, as in every other form; the end cancelled says what was applied stays. |
| `wontfixVerify` | When the maintainer directs wontfix on the recommendation, is the claim still verified first? | No, the outcome is applied at once. The maintainer has decided not to action it, so verifying adds nothing, and the text sends an already-implemented item straight to step 5. | assume | Direct: wontfixDirected goes to Transition, past Verify. |
| `moveComment` | Does a quick move to needs-info, ready-for-human or wontfix also post the comment its state asks for? | Yes, the same comment as after a triage: the text says 'Confirm what you're about to do (role changes, comment, close), then act', and the outcomes in step 5 carry their comments (for wontfix, according to why). The exception is ready-for-agent without grilling, where the text says to 'ask whether they want to write an agent brief'. | fact | ConfirmMove goes to ApplyOutcome and ConfirmClose to CloseItem, which draft and post the state's comment; AskBrief asks first for ready-for-agent. |
| `unlabeledFirst` | Does an unlabeled item get the needs-triage label when its triage starts? | Yes, apply needs-triage when its triage starts, before the context is gathered: 'an unlabeled issue normally goes to `needs-triage` first', and needs-triage means 'evaluation in progress'. A quick state override goes directly to the requested state. | fact | RequestKind: unlabeledTriage goes to MarkInTriage before Evaluate; a move goes to MoveTarget directly. |
| `draftReview` | Does the maintainer see a drafted comment before it is posted? | No, it is posted once drafted. The maintainer has already directed the outcome, and the text asks for no separate approval of the wording. In a quick override, the confirmation before acting already names the comment. | assume | ApplyOutcome and CloseItem: each draft goes straight to the step posting it; ConfirmMove and ConfirmClose name the comment of a quick move. |
| `trackerRefuses` | What happens when the tracker refuses a call or is down? | The run hands the drafted comment to the maintainer, says what was and was not applied, and stops, so the work is not lost. If no draft exists yet (for example when listing or reading), it just stops with the error and the maintainer asks again. | assume | The tracker's failure event trackerRefused: from Verify on it goes to HandOver, which writes handover.md with the drafted comment and what was and was not applied; before, to the end unreachable. |

## Outside systems and their fakes

- tracker: The project issue tracker. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's codebase, with its glossary, ADRs, triage documents and .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repository`.

## Departures (what the model cannot express)

- The reporter's reply does not itself move an item from needs-info to needs-triage: the next run finds the reply, lists the item for re-evaluation and triages it.: The reply comes on the tracker, days after the run that asked for it has ended; the source has the maintainer start each triage. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- The maintainer's override at any time is a new run asking for the move, or another state chosen in the forms.: A run holds one request; its forms already let the maintainer choose any state. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- A transition is unusual out of ready-for-agent, ready-for-human or wontfix, or out of needs-info before the reporter replied.: The source lists the normal transitions; these are the others. A quick move of an unlabeled item goes directly to the state asked for, as the owner answered. (source: "flag transitions that look unusual")
- The tracker config, the label mapping, AGENT-BRIEF.md and OUT-OF-SCOPE.md are read from docs/agents/ in the repository.: The source links or mentions them without their text; the fixtures hold short stand-ins. (source: "The mapping should have been provided to you")
- A maintainer who closes a form without answering ends the run as cancelled; what was already applied stays.: The source names no end for it. (source: "Wait for direction")
- For an enhancement, verifying checks what the request says of the current behavior.: The source says how only for a bug and a PR. (source: "check that the claim holds up")

## Out of scope

- Running /setup-matt-pocock-skills: It is another skill the user runs; this process only tells them to. (source: "tell the user to run `/setup-matt-pocock-skills`")
- What an AFK agent or a human does with a ready item: It follows the end of triage. (source: "an agent should take the next step on the diff")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `moveAsked`, `attentionAsked`, `listAsked`, `mappingMissing`, `notUnderstood`, `trackerRefused` |
| `Triage/ListAttention` | triager | small | low | `attentionListed`, `nothingFound`, `trackerRefused` |
| `Triage/ListItems` | triager | small | low | `shown`, `nothingFound`, `trackerRefused` |
| `Triage/ReadItem` | triager | small | low | `itemRead`, `trackerRefused` |
| `Triage/MarkInTriage` | triager | small | low | `markedInTriage`, `trackerRefused` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `claimConfirmed`, `claimFailed`, `detailMissing`, `trackerRefused` |
| `Triage/GrillRound` | triager | normal | medium | `roundReady`, `grilled` |
| `Triage/ApplyRole` | triager | small | low | `readyForAgent`, `trackerRefused` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `agentBriefDrafted` |
| `Triage/ApplyReadyForAgent` | triager | small | low | `readyForAgent`, `trackerRefused` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/ApplyReadyForHuman` | triager | small | low | `readyForHuman`, `trackerRefused` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `needsInfo`, `trackerRefused` |
| `Triage/DraftPointer` | triager | normal | medium | `pointerDrafted` |
| `Triage/DraftDecline` | triager | normal | medium | `declineDrafted` |
| `Triage/DraftRejection` | triager | normal | medium | `rejectionDrafted` |
| `Triage/RecordRejection` | triager | small | low | `rejectionRecorded` |
| `Triage/Close` | triager | small | low | `wontfix`, `trackerRefused` |
| `Triage/DraftProgress` | triager | normal | medium | `progressDrafted`, `noProgress` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `needsTriage`, `trackerRefused` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3454 lines of JSON; 1 process(es), 42 leaves (23 agent), 46 states with composites;
- library: 164 generated files, 28109 lines; 117 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (repository, request)
  Triage_agent-->>Triage: Interpret_rounds, failure, itemNumber, labelNames, notice, requestKind, targetState
  Triage->>Triage_agent: ReadItem (item.md, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, currentState, failure, itemKind, reporterReplied, stateRoles
  Triage->>Triage_agent: ListAttention (list.md, labelNames, repository)
  Triage_agent-->>Triage: list.md, ListAttention_rounds, failure
  Triage->>Triage_agent: ListItems (list.md, labelNames, repository, request)
  Triage_agent-->>Triage: list.md, ListItems_rounds, failure
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: MarkInTriage (itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: MarkInTriage_rounds, currentState, failure, rolesNow
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (context.md, item.md, itemKind, repository)
  Triage_agent-->>Triage: context.md, Gather_rounds
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, currentState, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Gather —failed→ EndUnreachable2
  Note over Triage: again: Recommend —checkFailed→ EndUnreachable2
  Note over Triage: again: Recommend —failed→ EndUnreachable2
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>role_maintainer: ConfirmClose: asks confirmClose
  role_maintainer-->>Triage: answers confirmClose
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, direction, itemKind, itemNumber, repository)
  Triage_agent-->>Triage: verification.md, Verify_rounds, failure
  Triage->>role_maintainer: ConfirmRole: asks confirmRole
  role_maintainer-->>Triage: answers confirmRole
  Note over Triage: CloseItem
  Triage->>Triage_agent: DraftPointer (context.md, grillNotes.md, item.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: DraftPointer_rounds, comment
  Triage->>Triage_agent: DraftDecline (context.md, grillNotes.md, item.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: DraftDecline_rounds, comment
  Triage->>Triage_agent: DraftRejection (context.md, grillNotes.md, item.md, rejection.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: rejection.md, DraftRejection_rounds, comment, rejectionPath
  Triage->>Triage_agent: Close (category, comment, itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: Close_rounds, closed, commentUrl, failure, rolesNow
  Triage->>Triage_agent: RecordRejection (rejection.md, rejectionPath, repository)
  Triage_agent-->>Triage: RecordRejection_rounds, recordedPath
  Note over Triage: again: DraftDecline —declineDrafted→ Close
  Note over Triage: again: RecordRejection —rejectionRecorded→ Close
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: ApplyRole (category, itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: ApplyRole_rounds, commentUrl, failure, rolesNow
  Triage->>Triage_agent: DraftAgentBrief (context.md, grillNotes.md, item.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: DraftAgentBrief_rounds, comment
  Triage->>Triage_agent: DraftHumanBrief (context.md, grillNotes.md, item.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: DraftHumanBrief_rounds, comment
  Triage->>Triage_agent: DraftNotes (context.md, grillNotes.md, item.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: DraftNotes_rounds, comment
  Triage->>Triage_agent: DraftProgress (context.md, grillNotes.md, item.md, verification.md, category, comment, direction, itemKind, itemNumber, repository, request)
  Triage_agent-->>Triage: DraftProgress_rounds, comment
  Note over Triage: Grill
  Triage->>Triage_agent: GrillRound (context.md, grillNotes.md, item.md, verification.md, direction, grillAnswers, grillQuestions, repository)
  Triage_agent-->>Triage: grillNotes.md, GrillRound_rounds, grillQuestions
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: AnswerRound —roundAnswered→ GrillRound
  Triage->>Triage_agent: ApplyReadyForAgent (category, comment, itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: ApplyReadyForAgent_rounds, commentUrl, failure, rolesNow
  Triage->>Triage_agent: ApplyReadyForHuman (category, comment, itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: ApplyReadyForHuman_rounds, commentUrl, failure, rolesNow
  Triage->>Triage_agent: ApplyNeedsInfo (category, comment, itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: ApplyNeedsInfo_rounds, commentUrl, failure, rolesNow
  Triage->>Triage_agent: ApplyNeedsTriage (category, comment, itemKind, itemNumber, labelNames, repository)
  Triage_agent-->>Triage: ApplyNeedsTriage_rounds, commentUrl, failure, rolesNow
  Note over Triage: again: Interpret —moveAsked→ ReadItem
  Note over Triage: again: Interpret —failed→ EndUnreachable
  Note over Triage: again: ReadItem —checkFailed→ EndUnreachable
  Note over Triage: again: ReadItem —failed→ EndUnreachable
  Note over Triage: again: ListAttention —checkFailed→ EndUnreachable
  Note over Triage: again: ListAttention —failed→ EndUnreachable
  Note over Triage: again: ListItems —checkFailed→ EndUnreachable
  Note over Triage: again: ListItems —failed→ EndUnreachable
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: ResolveConflict —conflictResolved→ RequestKind
  Note over Triage: again: MarkInTriage —markedInTriage→ Evaluate
  Note over Triage: again: MarkInTriage —checkFailed→ EndUnreachable
  Note over Triage: again: MarkInTriage —failed→ EndUnreachable
  Note over Triage: again: AskBrief —briefAccepted→ ConfirmMove
  Note over Triage: again: Transition —transitionUsual→ Outcome
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: Verify —checkFailed→ HandOver
  Note over Triage: again: Verify —failed→ HandOver
  Note over Triage: again: CloseItem —checkFailed→ HandOver
  Note over Triage: again: CloseItem —failed→ HandOver
  Note over Triage: again: CloseItem —trackerRefused→ HandOver
  Note over Triage: again: Outcome —closing→ CloseItem
  Note over Triage: again: ConfirmUnusual —transitionConfirmed→ Outcome
  Note over Triage: again: ConfirmUnusual —transitionRefused→ Settle
  Note over Triage: again: Settle —settled→ Transition
  Note over Triage: again: ApplyRole —trackerRefused→ HandOver
  Note over Triage: again: ApplyRole —checkFailed→ HandOver
  Note over Triage: again: ApplyRole —failed→ HandOver
  Note over Triage: again: DraftAgentBrief —checkFailed→ HandOver
  Note over Triage: again: DraftAgentBrief —failed→ HandOver
  Note over Triage: again: DraftHumanBrief —checkFailed→ HandOver
  Note over Triage: again: DraftHumanBrief —failed→ HandOver
  Note over Triage: again: DraftNotes —checkFailed→ HandOver
  Note over Triage: again: DraftNotes —failed→ HandOver
  Note over Triage: again: DraftProgress —noProgress→ ApplyNeedsTriage
  Note over Triage: again: DraftProgress —checkFailed→ HandOver
  Note over Triage: again: DraftProgress —failed→ HandOver
  Note over Triage: again: Grill —grilled→ Settle
  Note over Triage: again: Grill —checkFailed→ HandOver
  Note over Triage: again: Grill —failed→ HandOver
  Note over Triage: again: ApplyReadyForAgent —trackerRefused→ HandOver
  Note over Triage: again: ApplyReadyForAgent —checkFailed→ HandOver
  Note over Triage: again: ApplyReadyForAgent —failed→ HandOver
  Note over Triage: again: ApplyReadyForHuman —trackerRefused→ HandOver
  Note over Triage: again: ApplyReadyForHuman —checkFailed→ HandOver
  Note over Triage: again: ApplyReadyForHuman —failed→ HandOver
  Note over Triage: again: ApplyNeedsInfo —trackerRefused→ HandOver
  Note over Triage: again: ApplyNeedsInfo —checkFailed→ HandOver
  Note over Triage: again: ApplyNeedsInfo —failed→ HandOver
  Note over Triage: again: ApplyNeedsTriage —trackerRefused→ HandOver
  Note over Triage: again: ApplyNeedsTriage —checkFailed→ HandOver
  Note over Triage: again: ApplyNeedsTriage —failed→ HandOver
```

