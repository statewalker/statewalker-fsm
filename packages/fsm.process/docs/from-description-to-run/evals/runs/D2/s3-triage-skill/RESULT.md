# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (2620 lines) into 90 files (14725 lines). 46 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 128 pairs, 56 covering routes; 21 ms)
cases: ok (31 table leaves, 26634 cases, 24 from cases.json; 1517 ms)
  paths-needed: 24 crossings, 24 covered, 0 no path checks; keep 5 of 47 paths: answer-round-round-answered, cancelled, draft-rejection-comment-revised, pick-cancelled, real-ready-for-agent
PASS       answer-round-cancelled (cancelled)
PASS       answer-round-round-answered (needsTriage)
PASS       apply-needs-info-revised (needsInfo)
PASS       apply-needs-triage-revised (needsTriage)
PASS       apply-ready-for-agent-revised (readyForAgent)
PASS       apply-ready-for-human-revised (readyForHuman)
PASS       cancelled (cancelled)
PASS       check-failed (checkFailed)
PASS       close-wontfix-revised (wontfix)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-ready-cancelled (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-transition-confirmed (needsTriage)
PASS       direct-cancelled (cancelled)
PASS       draft-agent-brief-revised (readyForAgent)
PASS       draft-closing-comment-revised (wontfix)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-rejection-comment-revised (wontfix)
PASS       draft-triage-notes-revised (needsInfo)
PASS       explore-revised (needsTriage)
PASS       failed (failed)
PASS       grill-revised (needsTriage)
PASS       grill-shaped (needsTriage)
PASS       interpret-revised (shown)
PASS       list-state-revised (shown)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       note-progress-no-progress (needsTriage)
PASS       note-progress-revised (needsTriage)
PASS       pick-cancelled (cancelled)
PASS       read-item-revised (readyForAgent)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-revised (needsTriage)
PASS       record-rejection-revised (wontfix)
PASS       resolve-conflict-conflict-settled (readyForAgent)
PASS       settle-cancelled (cancelled)
PASS       settle-settled (needsTriage)
PASS       setup-needed (setupNeeded)
PASS       show-attention-revised (shown)
PASS       shown (shown)
PASS       verify-claim-failed (needsTriage)
PASS       verify-insufficient-detail (needsTriage)
PASS       verify-revised (needsTriage)
PASS       wontfix (wontfix)
  unproved  Triage: 48 of 128 pair(s) no path's trace takes, each on a covering route: ReadItem:failed, ShowAttention:failed, ListState:failed, ResolveConflict:reask, Pick:picked, Pick:reask, ConfirmReady:reask, ConfirmMove:reask, Explore:failed, ReadItem:checkFailed, ShowAttention:checkFailed, ListState:checkFailed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/ShowAttention: nothingWaiting → the end shown: sent as shown
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `shown` | `shown` | the shortest route to the end `shown` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `pick-picked` | `readyForAgent` | `Pick` sends `picked` back to `ReadItem` once |
| `resolve-conflict-conflict-settled` | `readyForAgent` | `ResolveConflict` sends `conflictSettled` back to `Route` once |
| `settle-settled` | `needsTriage` | `Settle` sends `settled` back to `Transition` once |
| `grill-shaped` | `needsTriage` | `Grill` sends `shaped` back to `Settle` twice, the second round with the same answers |
| `answer-round-round-answered` | `needsTriage` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `confirm-unusual-transition-confirmed` | `needsTriage` | `ConfirmUnusual` sends `transitionConfirmed` back to `Outcome` once |
| `outcome-for-agent` | `readyForAgent` | `Outcome` sends `forAgent` back to `DraftAgentBrief` once |
| `interpret-revised` | `shown` | `Interpret`'s check sends a malformed answer back once |
| `show-attention-revised` | `shown` | `ShowAttention`'s check sends a malformed answer back once |
| `list-state-revised` | `shown` | `ListState`'s check sends a malformed answer back once |
| `read-item-revised` | `readyForAgent` | `ReadItem`'s check sends a malformed answer back once |
| `explore-revised` | `needsTriage` | `Explore`'s check sends a malformed answer back once |
| `recommend-revised` | `needsTriage` | `Recommend`'s check sends a malformed answer back once |
| `verify-revised` | `needsTriage` | `Verify`'s check sends a malformed answer back once |
| `grill-revised` | `needsTriage` | `Grill`'s check sends a malformed answer back once |
| `draft-agent-brief-revised` | `readyForAgent` | `DraftAgentBrief`'s check sends a malformed answer back once |
| `apply-ready-for-agent-revised` | `readyForAgent` | `ApplyReadyForAgent`'s check sends a malformed answer back once |
| `draft-human-brief-revised` | `readyForHuman` | `DraftHumanBrief`'s check sends a malformed answer back once |
| `apply-ready-for-human-revised` | `readyForHuman` | `ApplyReadyForHuman`'s check sends a malformed answer back once |
| `draft-triage-notes-revised` | `needsInfo` | `DraftTriageNotes`'s check sends a malformed answer back once |
| `apply-needs-info-revised` | `needsInfo` | `ApplyNeedsInfo`'s check sends a malformed answer back once |
| `record-rejection-revised` | `wontfix` | `RecordRejection`'s check sends a malformed answer back once |
| `draft-rejection-comment-revised` | `wontfix` | `DraftRejectionComment`'s check sends a malformed answer back once |
| `draft-closing-comment-revised` | `wontfix` | `DraftClosingComment`'s check sends a malformed answer back once |
| `close-wontfix-revised` | `wontfix` | `CloseWontfix`'s check sends a malformed answer back once |
| `note-progress-revised` | `needsTriage` | `NoteProgress`'s check sends a malformed answer back once |
| `apply-needs-triage-revised` | `needsTriage` | `ApplyNeedsTriage`'s check sends a malformed answer back once |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled` |
| `confirm-ready-cancelled` | `cancelled` | `ConfirmReady` sends `cancelled` |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled` |
| `verify-claim-failed` | `needsTriage` | `Verify` sends `claimFailed` |
| `verify-insufficient-detail` | `needsTriage` | `Verify` sends `insufficientDetail` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled` |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled` |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled` |
| `note-progress-no-progress` | `needsTriage` | `NoteProgress` sends `noProgress` |

Notes:
- no writer of mode before it is read
- path pick-picked dropped: not realizable by the generated data (Route sends fullTriage, not quickReady)
- path outcome-for-agent dropped: not realizable by the generated data (Route sends quickReady, not quickMove)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `skipVerify` | When the maintainer directs wontfix or needs-triage after the recommendation, is the claim still verified first? | No: the outcome is applied at once. When the maintainer directs wontfix or needs-triage, there is nothing left for verification to feed (no brief, no grilling), and the maintainer's direction settles it. The text orders verification before grilling but does not say it is required for every outcome, so this is a choice. | assume | Direct: wontfix and needs-triage send applyNow to Transition, past Verify |
| `whoGrills` | Who decides that the request needs grilling? | The maintainer, on the verification report. The triage agent says whether it thinks the request needs fleshing out, but grilling takes the maintainer's time round by round, and the process already has the maintainer direct the next move ("Wait for direction"). | assume | Verify returns grillAdvice; the maintainer chooses grill or apply in Settle |
| `finalState` | Verification or grilling may change the picture: does the maintainer settle the state again before it is applied? | Yes: after the verification and after grilling. The maintainer owns the state, and a failed or insufficient verification ("a strong `needs-info` signal") or grilling can change it. If nothing changed, this is a short confirmation of the earlier direction. This is practice; the text only states "Wait for direction" after the recommendation. | assume | Settle, entered after Verify and again after Grill |
| `unusual` | Which transitions look unusual, so that triage asks before proceeding? | Out of ready-for-agent, ready-for-human or wontfix, and out of needs-info before the reporter replied. These go against the stated transitions ("`needs-info` returns to `needs-triage` once the reporter replies"). Going from unlabeled straight to an outcome is routine in a full triage ("an unlabeled issue normally goes to `needs-triage` first" describes the usual path, not a gate), so it needs no extra question. | assume | Transition's unusual branch, and the warning in ConfirmMove and ConfirmReady |
| `overrideComment` | On a quick move to needs-info, ready-for-human or wontfix, is the state's comment still written and posted? | Yes: as in a full triage, once the move is confirmed. The text lists the comment among what is confirmed and done: "Confirm what you're about to do (role changes, comment, close), then act. Skip grilling." Only grilling is skipped. For ready-for-agent without grilling, first ask whether the maintainer wants an agent brief. A wontfix comment still depends on why, as in step 5. | fact | ConfirmMove → Outcome, which drafts the state's comment; ConfirmReady asks about the agent brief; ConfirmMove asks wontfixReason |

## Outside systems and their fakes

- tracker: The project's issue tracker, reached with the CLI its config names (gh). Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's repository: code, tracker config, glossary, ADRs, out-of-scope records. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.
- reference docs: The skill's reference documents: AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docs`.

## Departures (what the model cannot express)

- "The maintainer can override at any time" is a request starting a run, or the state chosen at a form: A run cannot be interrupted between two forms by a free request. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- An unlabeled item is not first labelled needs-triage while it is being triaged; only the settled state is written: The run is the evaluation needs-triage stands for, and the source has labels applied in step 5. (source: "an unlabeled issue normally goes to `needs-triage` first")
- A maintainer who declines a form ends the run cancelled, nothing applied to the tracker: The only non-success end the source names, the missing setup, does not fit. (source: "Wait for direction")
- The contents of AGENT-BRIEF.md and OUT-OF-SCOPE.md are read from the docs folder at run time: The source links them without giving them. (source: "how to write durable agent briefs")

## Out of scope

- The reporter's reply moving needs-info back to needs-triage: The run ends at needs-info; the reply is found by a later run, which reads the notes and shows the item for attention. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- What an agent or a human then does with the ready item: It follows the end. (source: "an agent should take the next step on the diff")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemAsked`, `attentionAsked`, `listAsked`, `setupNeeded`, `notUnderstood` |
| `Triage/ShowAttention` | triager | normal | medium | `itemsFound`, `nothingWaiting` |
| `Triage/ListState` | triager | small | low | `shown` |
| `Triage/ReadItem` | triager | small | medium | `itemRead`, `stateConflict` |
| `Triage/Explore` | triager | normal | medium | `explored` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | big | high | `confirmed`, `claimFailed`, `insufficientDetail` |
| `Triage/Grill` | triager | big | high | `roundAsked`, `shaped` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `briefDrafted` |
| `Triage/ApplyReadyForAgent` | triager | small | low | `readyForAgent` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/ApplyReadyForHuman` | triager | small | low | `readyForHuman` |
| `Triage/DraftTriageNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `needsInfo` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/DraftRejectionComment` | triager | small | low | `rejectionDrafted` |
| `Triage/DraftClosingComment` | triager | normal | medium | `closingDrafted` |
| `Triage/CloseWontfix` | triager | small | low | `wontfix` |
| `Triage/NoteProgress` | triager | small | low | `progressDrafted`, `noProgress` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `needsTriage` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 2620 lines of JSON; 1 process(es), 31 leaves (20 agent), 32 states with composites;
- library: 90 generated files, 14725 lines; 46 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret
  Triage_agent-->>Triage: Interpret_rounds, itemRef, labels, mode, reply, state
  Triage->>Triage_agent: ReadItem (item.md, itemRef, labels)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, conflictingStates, currentState, itemKind, reporterReplied
  Triage->>Triage_agent: ShowAttention (attention.md, labels)
  Triage_agent-->>Triage: attention.md, ShowAttention_rounds
  Triage->>Triage_agent: ListState (list.md, labels, state)
  Triage_agent-->>Triage: list.md, ListState_rounds
  Triage->>Person: ResolveConflict: asks resolveConflict
  Person-->>Triage: answers resolveConflict
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ConfirmReady: asks confirmReady
  Person-->>Triage: answers confirmReady
  Triage->>Person: ConfirmMove: asks confirmMove
  Person-->>Triage: answers confirmMove
  Triage->>Triage_agent: Explore (context.md, item.md)
  Triage_agent-->>Triage: context.md, Explore_rounds
  Triage->>Triage_agent: DraftAgentBrief (comment.md, item.md, direction)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds
  Triage->>Triage_agent: ApplyReadyForAgent (category, itemKind, itemRef, labels)
  Triage_agent-->>Triage: ApplyReadyForAgent_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, currentState)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, state
  Triage->>Triage_agent: NoteProgress (comment.md, item.md, direction)
  Triage_agent-->>Triage: comment.md, NoteProgress_rounds
  Triage->>Triage_agent: DraftTriageNotes (comment.md, item.md, direction)
  Triage_agent-->>Triage: comment.md, DraftTriageNotes_rounds
  Triage->>Triage_agent: DraftHumanBrief (comment.md, item.md, direction)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, notDelegable
  Triage->>Triage_agent: RecordRejection (item.md, direction, itemRef)
  Triage_agent-->>Triage: RecordRejection_rounds, outOfScopeFile, rejection
  Triage->>Triage_agent: DraftClosingComment (comment.md, item.md, category, direction, wontfixReason)
  Triage_agent-->>Triage: comment.md, DraftClosingComment_rounds
  Triage->>Person: Direct: asks direct
  Person-->>Triage: answers direct
  Triage->>Triage_agent: ApplyNeedsTriage (category, itemKind, itemRef, labels)
  Triage_agent-->>Triage: ApplyNeedsTriage_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: ApplyNeedsInfo (comment.md, category, itemKind, itemRef, labels)
  Triage_agent-->>Triage: ApplyNeedsInfo_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: ApplyReadyForHuman (comment.md, category, itemKind, itemRef, labels)
  Triage_agent-->>Triage: ApplyReadyForHuman_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: DraftRejectionComment (comment.md, item.md, outOfScopeFile, rejection)
  Triage_agent-->>Triage: comment.md, DraftRejectionComment_rounds
  Triage->>Triage_agent: CloseWontfix (comment.md, category, itemKind, itemRef, labels)
  Triage_agent-->>Triage: CloseWontfix_rounds, appliedCategory, appliedState, closed, commentUrl
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, direction, itemKind, itemRef)
  Triage_agent-->>Triage: verification.md, Verify_rounds, grillAdvice, verified
  Triage->>Person: ConfirmUnusual: asks confirmUnusual
  Person-->>Triage: answers confirmUnusual
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, direction, grillAnswers, grillQuestions)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, grillQuestions
  Triage->>Person: AnswerRound: asks answerRound
  Person-->>Triage: answers answerRound
  Note over Triage: again: ResolveConflict —conflictSettled→ Route
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: DraftAgentBrief —briefDrafted→ ApplyReadyForAgent
  Note over Triage: again: Outcome —forAgent→ DraftAgentBrief
  Note over Triage: again: NoteProgress —noProgress→ ApplyNeedsTriage
  Note over Triage: again: DraftRejectionComment —rejectionDrafted→ CloseWontfix
  Note over Triage: again: Transition —usual→ Outcome
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: ConfirmUnusual —transitionConfirmed→ Outcome
  Note over Triage: again: Settle —settled→ Transition
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
```

