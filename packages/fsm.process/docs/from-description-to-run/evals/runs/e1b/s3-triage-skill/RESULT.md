# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4119 lines) into 140 files (27332 lines). 95 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Triage/process.fsm.json: Gather.contextGathered "The triager gathered the context and found no reporter's reply to earlier notes." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Gather.replyFound "The triager gathered the context and found the reporter's reply to earlier notes." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Triage 174 pairs, 56 covering routes; 21 ms)
cases: ok (68 table leaves, 17565 cases, 60 from cases.json; 994 ms)
  paths-needed: 20 crossings, 20 covered, 0 no path checks; keep 2 of 96 paths: grill-answer-round-answered-asked-again, real-settle-outcome-settled
  branches: 13 decision branches, 13 taken by a path
PASS       apply-role-check-failed (workStopped)
PASS       apply-role-failed (workStopped)
PASS       ask-brief-brief-asked (readyForAgent)
PASS       ask-brief-cancelled (cancelled)
PASS       ask-unusual-cancelled-2 (cancelled)
PASS       ask-unusual-cancelled (cancelled)
PASS       ask-unusual-unusual-approved (wontfix)
PASS       cancelled (cancelled)
PASS       close-item-check-failed (workStopped)
PASS       close-item-failed (workStopped)
PASS       close-rejected-check-failed (workStopped)
PASS       close-rejected-failed (workStopped)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-move-move-confirmed-sets-2 (readyForAgent)
PASS       confirm-move-move-confirmed-sets (readyForAgent)
PASS       conflict-conflict-settled (wontfix)
PASS       direct-cancelled (cancelled)
PASS       direct-claim-to-check-sets-2 (readyForAgent)
PASS       direct-outcome-directed-sets-2 (wontfix)
PASS       direct-outcome-directed-sets (wontfix)
PASS       explain-rejection-check-failed (workStopped)
PASS       explain-rejection-failed (workStopped)
PASS       explain-rejection-revised (wontfix)
PASS       gather-check-failed (workStopped)
PASS       gather-failed (workStopped)
PASS       grill-answer-cancelled (cancelled)
PASS       grill-answer-round-answered-asked-again (readyForAgent)
PASS       grill-answer-round-answered (readyForAgent)
PASS       grill-round-check-failed (workStopped)
PASS       grill-round-failed (workStopped)
PASS       grill-round-request-shaped (readyForAgent)
PASS       grill-round-revised (readyForAgent)
PASS       interpret-failed (workStopped)
PASS       interpret-revised (nothingWaiting)
PASS       item-not-found (itemNotFound)
PASS       judge-shape-check-failed (workStopped)
PASS       judge-shape-failed (workStopped)
PASS       list-items-check-failed (workStopped)
PASS       list-items-failed (workStopped)
PASS       list-items-revised (listed)
PASS       listed (listed)
PASS       mark-triage-check-failed (workStopped)
PASS       mark-triage-failed (workStopped)
PASS       mode-full-triage-outcome-bug-rejected (wontfix)
PASS       mode-full-triage-outcome-enhancement-rejected (wontfix)
PASS       mode-full-triage-outcome-evaluation-open (needsTriage)
PASS       needs-triage (needsTriage)
PASS       note-progress-check-failed (workStopped)
PASS       note-progress-failed (workStopped)
PASS       note-progress-nothing-to-note (needsTriage)
PASS       note-progress-revised (needsTriage)
PASS       nothing-waiting (nothingWaiting)
PASS       outcome-human-brief-needed-ready-for-human (readyForHuman)
PASS       outcome-notes-needed-needs-info (needsInfo)
PASS       overview-check-failed (workStopped)
PASS       overview-failed (workStopped)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (wontfix)
PASS       read-item-check-failed (workStopped)
PASS       read-item-failed (workStopped)
PASS       read-item-revised (wontfix)
PASS       ready-for-agent (readyForAgent)
PASS       recommend-check-failed (workStopped)
PASS       recommend-failed (workStopped)
PASS       record-rejection-check-failed (workStopped)
PASS       record-rejection-failed (workStopped)
PASS       record-rejection-revised (wontfix)
PASS       request-unclear (requestUnclear)
PASS       settle-cancelled (cancelled)
PASS       settle-grilling-asked-sets-2 (readyForAgent)
PASS       settle-grilling-asked (readyForAgent)
PASS       settle-outcome-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       transition-unusual-move-outcome-bug-rejected (wontfix)
PASS       transition-unusual-move-outcome-enhancement-rejected (wontfix)
PASS       transition-unusual-move-outcome-evaluation-open (needsTriage)
PASS       transition-usual-from-info-outcome-bug-rejected (wontfix)
PASS       transition-usual-from-info-outcome-enhancement-rejected (wontfix)
PASS       transition-usual-from-info-outcome-evaluation-open (needsTriage)
PASS       transition-usual-from-info (wontfix)
PASS       verify-check-failed (workStopped)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-detail-missing (readyForAgent)
PASS       verify-failed (workStopped)
PASS       verify-revised (readyForAgent)
PASS       wontfix (wontfix)
PASS       work-stopped (workStopped)
PASS       write-agent-brief-check-failed (workStopped)
PASS       write-agent-brief-failed (workStopped)
PASS       write-built-check-failed (workStopped)
PASS       write-built-failed (workStopped)
PASS       write-human-brief-check-failed (workStopped)
PASS       write-human-brief-failed (workStopped)
PASS       write-notes-check-failed (workStopped)
PASS       write-notes-failed (workStopped)
  unproved  Triage: 7 of 174 pair(s) no path's trace takes, each on a covering route: Conflict:reask, Attention/Pick:reask, ConfirmMove:reask, ApplyOutcome/AskBrief:reask, Evaluate/Direct:reask, AskUnusual:reask, Shape/Settle:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/ListItems: itemsListed → the end listed: sent as listed
EVENT   Triage/CloseItem: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/CloseRejected: enhancementClosed → the end wontfix: sent as wontfix
EVENT   Triage/InterpretFailed: interpretFailed → the end workStopped: sent as workStopped
EVENT   Triage/InterpretCheckFailed: interpretCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/OverviewFailed: overviewFailed → the end workStopped: sent as workStopped
EVENT   Triage/OverviewCheckFailed: overviewCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/ListItemsFailed: listItemsFailed → the end workStopped: sent as workStopped
EVENT   Triage/ListItemsCheckFailed: listItemsCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/ReadItemFailed: readItemFailed → the end workStopped: sent as workStopped
EVENT   Triage/ReadItemCheckFailed: readItemCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/GatherFailed: gatherFailed → the end workStopped: sent as workStopped
EVENT   Triage/GatherCheckFailed: gatherCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecommendStopped: recommendStopped → the end workStopped: sent as workStopped
EVENT   Triage/VerifyFailed: verifyFailed → the end workStopped: sent as workStopped
EVENT   Triage/VerifyCheckFailed: verifyCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/JudgeShapeStopped: judgeShapeStopped → the end workStopped: sent as workStopped
EVENT   Triage/GrillRoundFailed: grillRoundFailed → the end workStopped: sent as workStopped
EVENT   Triage/GrillRoundCheckFailed: grillRoundCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteAgentBriefFailed: writeAgentBriefFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteAgentBriefCheckFailed: writeAgentBriefCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteHumanBriefFailed: writeHumanBriefFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteHumanBriefCheckFailed: writeHumanBriefCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteNotesFailed: writeNotesFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteNotesCheckFailed: writeNotesCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteBuiltFailed: writeBuiltFailed → the end workStopped: sent as workStopped
EVENT   Triage/WriteBuiltCheckFailed: writeBuiltCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecordRejectionFailed: recordRejectionFailed → the end workStopped: sent as workStopped
EVENT   Triage/RecordRejectionCheckFailed: recordRejectionCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/ExplainRejectionFailed: explainRejectionFailed → the end workStopped: sent as workStopped
EVENT   Triage/ExplainRejectionCheckFailed: explainRejectionCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/NoteProgressStopped: noteProgressStopped → the end workStopped: sent as workStopped
EVENT   Triage/ApplyRoleFailed: applyRoleFailed → the end workStopped: sent as workStopped
EVENT   Triage/ApplyRoleCheckFailed: applyRoleCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseItemFailed: closeItemFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseItemCheckFailed: closeItemCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseRejectedFailed: closeRejectedFailed → the end workStopped: sent as workStopped
EVENT   Triage/CloseRejectedCheckFailed: closeRejectedCheckFailed → the end workStopped: sent as workStopped
EVENT   Triage/MarkTriageFailed: markTriageFailed → the end workStopped: sent as workStopped
EVENT   Triage/MarkTriageCheckFailed: markTriageCheckFailed → the end workStopped: sent as workStopped
```

## Findings

None is open. The compiler dropped 6 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `request-unclear` | `requestUnclear` | the shortest route to the end `requestUnclear` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `conflict-conflict-settled` | `wontfix` | `Conflict` sends `conflictSettled` back to `Mode` once |
| `settle-outcome-settled` | `readyForAgent` | `Settle` sends `outcomeSettled` back to `Transition` once |
| `grill-round-request-shaped` | `readyForAgent` | `GrillRound` sends `requestShaped` back to `Settle` once |
| `grill-answer-round-answered` | `readyForAgent` | `GrillAnswer` sends `roundAnswered` back to `GrillRound` twice, the second round with the same answers |
| `transition-usual-from-info` | `wontfix` | `Transition` sends `usualFromInfo` back to `Outcome` once |
| `ask-unusual-unusual-approved` | `wontfix` | `AskUnusual` sends `unusualApproved` back to `Outcome` once |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `Overview` |
| `list-items-revised` | `listed` | the check sends a malformed answer back once: `ListItems` |
| `read-item-revised` | `wontfix` | the check sends a malformed answer back once: `ReadItem`, `Gather`, `Recommend`, `WriteBuilt`, `CloseItem` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `JudgeShape`, `WriteAgentBrief`, `ApplyRole` |
| `grill-round-revised` | `readyForAgent` | the check sends a malformed answer back once: `GrillRound` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection`, `CloseRejected` |
| `explain-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `ExplainRejection` |
| `note-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `NoteProgress`, `MarkTriage` |
| `interpret-failed` | `workStopped` | `Interpret` sends `failed` |
| `overview-check-failed` | `workStopped` | `Overview` sends `checkFailed` |
| `overview-failed` | `workStopped` | `Overview` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-items-check-failed` | `workStopped` | `ListItems` sends `checkFailed` |
| `list-items-failed` | `workStopped` | `ListItems` sends `failed` |
| `read-item-check-failed` | `workStopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `workStopped` | `ReadItem` sends `failed` |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `gather-check-failed` | `workStopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `workStopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `workStopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `workStopped` | `Recommend` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-detail-missing` | `readyForAgent` | `Verify` sends `detailMissing` |
| `verify-check-failed` | `workStopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `workStopped` | `Verify` sends `failed` |
| `judge-shape-check-failed` | `workStopped` | `JudgeShape` sends `checkFailed` |
| `judge-shape-failed` | `workStopped` | `JudgeShape` sends `failed` |
| `settle-grilling-asked` | `readyForAgent` | `Settle` sends `grillingAsked` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `grill-round-check-failed` | `workStopped` | `GrillRound` sends `checkFailed` |
| `grill-round-failed` | `workStopped` | `GrillRound` sends `failed` |
| `grill-answer-cancelled` | `cancelled` | `GrillAnswer` sends `cancelled`, declined |
| `ask-unusual-cancelled` | `cancelled` | `AskUnusual` sends `cancelled` |
| `ask-unusual-cancelled-2` | `cancelled` | `AskUnusual` sends `cancelled`, declined |
| `ask-brief-brief-asked` | `readyForAgent` | `AskBrief` sends `briefAsked` |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled`, declined |
| `write-agent-brief-check-failed` | `workStopped` | `WriteAgentBrief` sends `checkFailed` |
| `write-agent-brief-failed` | `workStopped` | `WriteAgentBrief` sends `failed` |
| `write-human-brief-check-failed` | `workStopped` | `WriteHumanBrief` sends `checkFailed` |
| `write-human-brief-failed` | `workStopped` | `WriteHumanBrief` sends `failed` |
| `write-notes-check-failed` | `workStopped` | `WriteNotes` sends `checkFailed` |
| `write-notes-failed` | `workStopped` | `WriteNotes` sends `failed` |
| `write-built-check-failed` | `workStopped` | `WriteBuilt` sends `checkFailed` |
| `write-built-failed` | `workStopped` | `WriteBuilt` sends `failed` |
| `record-rejection-check-failed` | `workStopped` | `RecordRejection` sends `checkFailed` |
| `record-rejection-failed` | `workStopped` | `RecordRejection` sends `failed` |
| `explain-rejection-check-failed` | `workStopped` | `ExplainRejection` sends `checkFailed` |
| `explain-rejection-failed` | `workStopped` | `ExplainRejection` sends `failed` |
| `note-progress-nothing-to-note` | `needsTriage` | `NoteProgress` sends `nothingToNote` |
| `note-progress-check-failed` | `workStopped` | `NoteProgress` sends `checkFailed` |
| `note-progress-failed` | `workStopped` | `NoteProgress` sends `failed` |
| `apply-role-check-failed` | `workStopped` | `ApplyRole` sends `checkFailed` |
| `apply-role-failed` | `workStopped` | `ApplyRole` sends `failed` |
| `close-item-check-failed` | `workStopped` | `CloseItem` sends `checkFailed` |
| `close-item-failed` | `workStopped` | `CloseItem` sends `failed` |
| `close-rejected-check-failed` | `workStopped` | `CloseRejected` sends `checkFailed` |
| `close-rejected-failed` | `workStopped` | `CloseRejected` sends `failed` |
| `mark-triage-check-failed` | `workStopped` | `MarkTriage` sends `checkFailed` |
| `mark-triage-failed` | `workStopped` | `MarkTriage` sends `failed` |
| `confirm-move-move-confirmed-sets` | `readyForAgent` | `ConfirmMove` sets `direction` where `has(answer.note)` |
| `confirm-move-move-confirmed-sets-2` | `readyForAgent` | `ConfirmMove` sets `direction` where not `has(answer.note)` |
| `direct-claim-to-check-sets-2` | `readyForAgent` | `Direct` sets `direction` where not `has(answer.note)` |
| `direct-outcome-directed-sets` | `wontfix` | `Direct` sets `direction` where `has(answer.note)` |
| `direct-outcome-directed-sets-2` | `wontfix` | `Direct` sets `direction` where not `has(answer.note)` |
| `settle-grilling-asked-sets-2` | `readyForAgent` | `Settle` sets `direction` where not `has(answer.note)` |
| `mode-full-triage-outcome-enhancement-rejected` | `wontfix` | `Mode` sends `fullTriage`, then `Outcome` sends `enhancementRejected` |
| `mode-full-triage-outcome-bug-rejected` | `wontfix` | `Mode` sends `fullTriage`, then `Outcome` sends `bugRejected` |
| `mode-full-triage-outcome-evaluation-open` | `needsTriage` | `Mode` sends `fullTriage`, then `Outcome` sends `evaluationOpen` |
| `transition-usual-from-info-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `usualFromInfo`, then `Outcome` sends `enhancementRejected` |
| `transition-usual-from-info-outcome-bug-rejected` | `wontfix` | `Transition` sends `usualFromInfo`, then `Outcome` sends `bugRejected` |
| `transition-usual-from-info-outcome-evaluation-open` | `needsTriage` | `Transition` sends `usualFromInfo`, then `Outcome` sends `evaluationOpen` |
| `transition-unusual-move-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `unusualMove`, then `Outcome` sends `enhancementRejected` |
| `transition-unusual-move-outcome-bug-rejected` | `wontfix` | `Transition` sends `unusualMove`, then `Outcome` sends `bugRejected` |
| `transition-unusual-move-outcome-evaluation-open` | `needsTriage` | `Transition` sends `unusualMove`, then `Outcome` sends `evaluationOpen` |
| `outcome-human-brief-needed-ready-for-human` | `readyForHuman` | `Outcome` sends `humanBriefNeeded`, then the end `readyForHuman` |
| `outcome-notes-needed-needs-info` | `needsInfo` | `Outcome` sends `notesNeeded`, then the end `needsInfo` |
| `grill-answer-round-answered-asked-again` | `readyForAgent` | `GrillAnswer` sends `roundAnswered` back to `GrillRound` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `GrillAnswer` (speculative) |

Notes:
- no writer of currentState before it is read
- no writer of reporterReplied before it is read
- path ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)
- path needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path write-human-brief-revised dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path write-notes-revised dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path outcome-human-brief-needed-needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path outcome-notes-needed-ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `grillingNeeded` | Who decides whether a request needs grilling? | The triager, on its own judgment. Step 4 ("Grill (if needed). If the request needs fleshing out, call the Skill tool...") is addressed to whoever is triaging and asks for no extra approval; the maintainer can still direct otherwise at any time. | assume | Step JudgeShape: the triager routes to GrillRound or Settle. The maintainer directs otherwise in GrillAnswer (it is enough) and Settle (grill further). |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may stop while the run waits for them to pick an item. The run ends as cancelled with the tracker unchanged, since no item has been chosen and there is no work in progress to keep or undo. This is practice, not text: "override at any time" is about state transitions. | fact | Step Pick: declining it ends the run at cancelled, no longer at listed. |
| `verifyWhich` | Is the claim also verified when the maintainer directs wontfix or needs-triage? | No, those outcomes are applied directly. Verification serves grilling and the brief ("Before any grilling, check that the claim holds up"; "A confirmed verification makes a much stronger agent brief"), and a maintainer who directs wontfix or needs-triage needs neither. | assume | Step Direct: outcomeDirected goes to Transition, past Verify. |
| `reporterReply` | Does a run wait for the reporter after needs-info? | No, it ends, and a later run resumes from the notes. The text says "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered", and the attention list surfaces "`needs-info` with reporter activity since the last triage notes". | fact | End needsInfo; a later run resumes in Gather (replyFound) and Recommend, and Overview lists the item. |
| `unlabeledFirst` | May a full triage take an unlabeled item straight to its outcome without applying needs-triage first? | Yes, the session is the evaluation. `needs-triage` means "maintainer needs to evaluate", so an interim label adds nothing when the maintainer is deciding in this session, and "normally" leaves room for this. | assume | Step Transition, branch usualFromTriage. |
| `unusualRefused` | What happens when the maintainer says no to an unusual transition? | The run stops with the tracker unchanged. "Ask before proceeding" means nothing is applied without a yes, and stopping is the smallest safe outcome; the maintainer can start again with a new direction. | assume | Step AskUnusual: a reject ends the run at cancelled. |
| `moveComment` | Does a direct move to a state other than ready-for-agent post the comment step 5 gives that state? | Yes, as confirmed. The text says "Confirm what you're about to do (role changes, comment, close), then act." For ready-for-agent without a grilling session, ask first whether they want an agent brief. | fact | Step ConfirmMove goes to phase ApplyOutcome, whose Outcome step routes to the state's comment; briefOpen asks in AskBrief first. |

## Outside systems and their fakes

- issue tracker: The project's issue tracker, holding issues, pull requests, labels and comments. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, glossary, ADRs, tracker config and .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `codebase`.
- reference docs: The skill's reference documents AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `skillDocs`.

## Departures (what the model cannot express)

- The maintainer can override only at the questions the run asks, or with a new run asking for a move: While an agent works nobody is asked; every form lets the maintainer choose any outcome. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- The tracker config and label mapping are files in the codebase, at paths given by parameters: The source says they are provided but not where. (source: "The mapping should have been provided to you")
- An enhancement without code is verified by confirming that the behaviour is missing: The source gives a method only for bugs and pull requests. (source: "check that the claim holds up")
- A step that cannot work ends the run with a notice to the maintainer: The source does not say what happens when the tracker or the repository cannot be reached. (source: "Interpret the request and act")
- The .out-of-scope/, glossary and ADR changes are left uncommitted in the codebase: The source asks for them to be written and says nothing of committing. (source: "write to `.out-of-scope/`")

## Out of scope

- The skill's front matter: It configures the source's own runtime, not the process. (source: "disable-model-invocation: true")
- Running the setup skill: The maintainer runs it after this process ends with the notice. (source: "run `/setup-matt-pocock-skills`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `attentionAsked`, `moveAsked`, `listAsked`, `mappingMissing`, `requestUnclear` |
| `Triage/Overview` | triager | small | low | `attentionFound`, `nothingWaiting` |
| `Triage/ListItems` | triager | small | low | `itemsListed` |
| `Triage/ReadItem` | triager | small | low | `newItemRead`, `itemRead`, `rolesConflict`, `itemNotFound` |
| `Triage/Gather` | triager | normal | medium | `contextGathered`, `replyFound` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `claimConfirmed`, `claimFailed`, `detailMissing` |
| `Triage/JudgeShape` | triager | normal | medium | `shapeClear`, `grillingNeeded` |
| `Triage/GrillRound` | triager | big | high | `roundReady`, `requestShaped` |
| `Triage/WriteAgentBrief` | triager | big | high | `agentBriefWritten` |
| `Triage/WriteHumanBrief` | triager | big | high | `humanBriefWritten` |
| `Triage/WriteNotes` | triager | normal | medium | `notesWritten` |
| `Triage/WriteBuilt` | triager | normal | medium | `builtExplained` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/ExplainRejection` | triager | normal | medium | `rejectionExplained` |
| `Triage/NoteProgress` | triager | small | low | `progressNoted`, `nothingToNote` |
| `Triage/ApplyRole` | triager | small | low | `readyForAgent`, `readyForHuman`, `needsInfo` |
| `Triage/CloseItem` | triager | small | low | `itemClosed` |
| `Triage/CloseRejected` | triager | small | low | `enhancementClosed` |
| `Triage/MarkTriage` | triager | small | low | `needsTriage` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4119 lines of JSON; 1 process(es), 68 leaves (20 agent), 73 states with composites;
- library: 140 generated files, 27332 lines; 95 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (codebase, labelMapping, request)
  Triage_agent-->>Triage: Interpret_rounds, itemNumber, mode, notice, outcome
  Triage->>Triage_agent: ReadItem (codebase, itemNumber, labelMapping, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: ReadItem_rounds, category, currentState, itemKind, notice, states
  Note over Triage: Attention
  Triage->>Triage_agent: Overview (listing.md, codebase, labelMapping, sentOverview, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: listing.md, Overview_rounds, sentListItems, sentOverview, waiting
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ListItems (listing.md, codebase, labelMapping, request, sentListItems, trackerConfig, trackerRepo)
  Triage_agent-->>Triage: listing.md, ListItems_rounds, sentListItems, sentOverview
  Triage->>role_maintainer: Conflict: asks conflict
  role_maintainer-->>Triage: answers conflict
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (context.md, codebase, itemKind, itemNumber, sentGather, trackerRepo)
  Triage_agent-->>Triage: context.md, Gather_rounds, reporterReplied, sentGather
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, currentState, itemKind, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, outcome, sentRecommend
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Gather —replyFound→ Recommend
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: ApplyOutcome
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>Triage_agent: WriteAgentBrief (comment.md, context.md, grilling.md, verification.md, category, codebase, direction, itemKind, itemNumber, sentWriteAgentBrief, skillDocs, trackerRepo)
  Triage_agent-->>Triage: comment.md, WriteAgentBrief_rounds, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: WriteHumanBrief (comment.md, context.md, grilling.md, verification.md, category, codebase, direction, itemKind, itemNumber, sentWriteHumanBrief, skillDocs, trackerRepo)
  Triage_agent-->>Triage: comment.md, WriteHumanBrief_rounds, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: WriteNotes (comment.md, context.md, grilling.md, verification.md, codebase, direction, itemKind, itemNumber, sentWriteNotes, trackerRepo)
  Triage_agent-->>Triage: comment.md, WriteNotes_rounds, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: WriteBuilt (comment.md, context.md, codebase, direction, itemKind, itemNumber, sentWriteBuilt, trackerRepo)
  Triage_agent-->>Triage: comment.md, WriteBuilt_rounds, implementedAt, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: RecordRejection (comment.md, context.md, grilling.md, codebase, direction, itemKind, itemNumber, sentRecordRejection, skillDocs, trackerRepo)
  Triage_agent-->>Triage: comment.md, RecordRejection_rounds, rejectionFile, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: ExplainRejection (comment.md, context.md, grilling.md, verification.md, codebase, direction, itemKind, itemNumber, sentExplainRejection, trackerRepo)
  Triage_agent-->>Triage: comment.md, ExplainRejection_rounds, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: NoteProgress (comment.md, context.md, grilling.md, verification.md, direction, itemNumber, sentNoteProgress)
  Triage_agent-->>Triage: comment.md, NoteProgress_rounds, sentExplainRejection, sentNoteProgress, sentRecordRejection, sentWriteAgentBrief, sentWriteBuilt, sentWriteHumanBrief, sentWriteNotes
  Triage->>Triage_agent: ApplyRole (comment.md, category, codebase, itemKind, itemNumber, labelMapping, outcome, trackerRepo)
  Triage_agent-->>Triage: ApplyRole_rounds, appliedCategory, appliedState, commentUrl
  Triage->>Triage_agent: CloseItem (comment.md, category, codebase, itemKind, itemNumber, labelMapping, trackerRepo)
  Triage_agent-->>Triage: CloseItem_rounds, appliedCategory, appliedState, commentUrl, itemState
  Triage->>Triage_agent: CloseRejected (comment.md, category, codebase, itemKind, itemNumber, labelMapping, rejectionFile, trackerRepo)
  Triage_agent-->>Triage: CloseRejected_rounds, appliedCategory, appliedState, commentUrl, itemState
  Triage->>Triage_agent: MarkTriage (comment.md, category, codebase, itemKind, itemNumber, labelMapping, trackerRepo)
  Triage_agent-->>Triage: MarkTriage_rounds, appliedCategory, appliedState, commentUrl
  Note over Triage: again: AskBrief —briefAsked→ WriteAgentBrief
  Note over Triage: again: WriteAgentBrief —agentBriefWritten→ ApplyRole
  Note over Triage: again: WriteHumanBrief —humanBriefWritten→ ApplyRole
  Note over Triage: again: WriteNotes —notesWritten→ ApplyRole
  Note over Triage: again: ExplainRejection —rejectionExplained→ CloseItem
  Note over Triage: again: NoteProgress —nothingToNote→ MarkTriage
  Note over Triage: again: NoteProgress —failed→ NoteProgressStopped
  Note over Triage: Shape
  Triage->>Triage_agent: Verify (context.md, verification.md, category, codebase, direction, itemKind, itemNumber, sentVerify, trackerRepo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, sentVerify
  Triage->>Triage_agent: JudgeShape (context.md, verification.md, direction, outcome)
  Triage_agent-->>Triage: JudgeShape_rounds, shapeNote
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: GrillRound (context.md, grilling.md, verification.md, codebase, direction, grillAnswers, grillQuestions, sentGrillRound, shapeNote)
  Triage_agent-->>Triage: grilling.md, GrillRound_rounds, grillQuestions, sentGrillRound
  Triage->>role_maintainer: GrillAnswer: asks grillAnswer
  role_maintainer-->>Triage: answers grillAnswer
  Note over Triage: again: Verify —claimFailed→ JudgeShape
  Note over Triage: again: Verify —detailMissing→ JudgeShape
  Note over Triage: again: JudgeShape —failed→ JudgeShapeStopped
  Note over Triage: again: Settle —grillingAsked→ GrillRound
  Note over Triage: again: GrillRound —requestShaped→ Settle
  Note over Triage: again: GrillAnswer —roundAnswered→ GrillRound
  Triage->>role_maintainer: AskUnusual: asks askUnusual
  role_maintainer-->>Triage: answers askUnusual
  Note over Triage: again: Interpret —moveAsked→ ReadItem
  Note over Triage: again: ReadItem —itemRead→ Mode
  Note over Triage: again: Attention —picked→ ReadItem
  Note over Triage: again: Conflict —conflictSettled→ Mode
  Note over Triage: again: Shape —outcomeSettled→ Transition
  Note over Triage: again: Transition —usualFromTriage→ ApplyOutcome
  Note over Triage: again: Transition —usualFromInfo→ ApplyOutcome
  Note over Triage: again: AskUnusual —unusualApproved→ ApplyOutcome
```

