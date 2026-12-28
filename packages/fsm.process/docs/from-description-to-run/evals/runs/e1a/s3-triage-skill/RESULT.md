# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3754 lines) into 134 files (28680 lines). 91 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Triage/process.fsm.json: Gather.contextGathered "The agent found no existing implementation and recommended a state." joins two facts ("and recommended"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Triage 152 pairs, 58 covering routes; 38 ms)
cases: ok (47 table leaves, 27252 cases, 63 from cases.json; 2071 ms)
  paths-needed: 28 crossings, 28 covered, 0 no path checks; keep 2 of 92 paths: answer-questions-answered-asked-again, real-as-given
  branches: 15 decision branches, 15 taken by a path
PASS       answer-questions-answered-asked-again (readyForAgent)
PASS       answer-questions-answered (readyForAgent)
PASS       answer-questions-cancelled (cancelled)
PASS       apply-check-failed (stopped)
PASS       apply-failed (stopped)
PASS       apply-stopped (stopped)
PASS       as-given (readyForAgent)
PASS       cancelled (cancelled)
PASS       close-enhancement-check-failed (stopped)
PASS       close-enhancement-failed (stopped)
PASS       close-enhancement-stopped (stopped)
PASS       close-item-check-failed (stopped)
PASS       close-item-failed (stopped)
PASS       close-item-stopped (stopped)
PASS       confirm-override-cancelled (cancelled)
PASS       confirm-override-confirmed-arm-1 (readyForAgent)
PASS       confirm-override-confirmed-arm-2-agent-brief-due-implemented-due (wontfix)
PASS       confirm-override-confirmed-sets-2 (readyForAgent)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-choose-again (readyForAgent)
PASS       direct-cancelled (cancelled)
PASS       direct-outcome-chosen-sets-2 (readyForAgent)
PASS       direct-outcome-chosen-sets (readyForAgent)
PASS       direct-verify-asked-sets-2 (readyForAgent)
PASS       draft-brief-check-failed (stopped)
PASS       draft-brief-failed (stopped)
PASS       draft-bug-rejection-check-failed (stopped)
PASS       draft-bug-rejection-failed (stopped)
PASS       draft-bug-rejection-revised (wontfix)
PASS       draft-enhancement-rejection-check-failed (stopped)
PASS       draft-enhancement-rejection-failed (stopped)
PASS       draft-enhancement-rejection-revised (wontfix)
PASS       draft-human-brief-check-failed (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-implemented-check-failed (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-implemented-revised (wontfix)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-progress-no-progress (needsTriage)
PASS       draft-progress-progress-drafted (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       gather-already-built (readyForAgent)
PASS       gather-check-failed (stopped)
PASS       gather-failed (stopped)
PASS       grill-check-failed (stopped)
PASS       grill-failed (stopped)
PASS       grill-request-shaped (readyForAgent)
PASS       grill-revised (readyForAgent)
PASS       item-not-found (itemNotFound)
PASS       keep-in-triage-check-failed (stopped)
PASS       keep-in-triage-failed (stopped)
PASS       keep-in-triage-stopped (stopped)
PASS       list-attention-check-failed (stopped)
PASS       list-attention-failed (stopped)
PASS       list-attention-stopped (stopped)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-nothing-to-do (nothingToDo)
PASS       list-ready-revised (listed)
PASS       list-ready-stopped (stopped)
PASS       listed (listed)
PASS       needs-triage (needsTriage)
PASS       not-triage (notTriage)
PASS       nothing-to-do (nothingToDo)
PASS       outcome-human-brief-due-ready-for-human (readyForHuman)
PASS       outcome-notes-due-needs-info (needsInfo)
PASS       pick-picked (readyForAgent)
PASS       read-item-check-failed (stopped)
PASS       read-item-failed (stopped)
PASS       read-item-revised (readyForAgent)
PASS       read-request-check-failed (stopped)
PASS       read-request-failed (stopped)
PASS       read-request-revised (nothingToDo)
PASS       ready-for-agent (readyForAgent)
PASS       resolve-conflict-cancelled (cancelled)
PASS       settle-cancelled (cancelled)
PASS       settle-grill-asked-sets-2 (readyForAgent)
PASS       settle-grill-asked-sets (readyForAgent)
PASS       settle-outcome-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       stopped (stopped)
PASS       verify-check-failed (stopped)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-failed (stopped)
PASS       verify-insufficient-detail (readyForAgent)
PASS       verify-revised (readyForAgent)
PASS       verify-stopped (stopped)
PASS       wontfix (wontfix)
  unproved  Triage: 6 of 152 pair(s) no path's trace takes, each on a covering route: Pick:reask, Look/ResolveConflict:reask, ConfirmOverride:reask, Direct:reask, Examine/Settle:reask, ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/ReadRequest: setupMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/ListAttention: nothingWaiting → the end nothingToDo: sent as nothingToDo
EVENT   Triage/ListAttention: trackerDown → the end stopped: sent as stopped
EVENT   Triage/Pick: nonePicked → the end cancelled: sent as cancelled
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
EVENT   Triage/ListReady: noneReady → the end nothingToDo: sent as nothingToDo
EVENT   Triage/ListReady: trackerDown → the end stopped: sent as stopped
EVENT   Triage/ReadItem: itemMissing → the end itemNotFound: sent as itemNotFound
EVENT   Triage/ReadItem: trackerDown → the end stopped: sent as stopped
EVENT   Triage/Verify: trackerDown → the end stopped: sent as stopped
EVENT   Triage/Apply: agentReady → the end readyForAgent: sent as readyForAgent
EVENT   Triage/Apply: humanReady → the end readyForHuman: sent as readyForHuman
EVENT   Triage/Apply: infoAsked → the end needsInfo: sent as needsInfo
EVENT   Triage/Apply: trackerDown → the end stopped: sent as stopped
EVENT   Triage/KeepInTriage: keptInTriage → the end needsTriage: sent as needsTriage
EVENT   Triage/KeepInTriage: trackerDown → the end stopped: sent as stopped
EVENT   Triage/CloseItem: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/CloseItem: trackerDown → the end stopped: sent as stopped
EVENT   Triage/CloseEnhancement: enhancementClosed → the end wontfix: sent as wontfix
EVENT   Triage/CloseEnhancement: trackerDown → the end stopped: sent as stopped
EVENT   Triage/ReadRequestStopped: readRequestStopped → the end stopped: sent as stopped
EVENT   Triage/ListAttentionStopped: listAttentionStopped → the end stopped: sent as stopped
EVENT   Triage/ListReadyStopped: listReadyStopped → the end stopped: sent as stopped
EVENT   Triage/ReadItemStopped: readItemStopped → the end stopped: sent as stopped
EVENT   Triage/GatherStopped: gatherStopped → the end stopped: sent as stopped
EVENT   Triage/VerifyStopped: verifyStopped → the end stopped: sent as stopped
EVENT   Triage/GrillStopped: grillStopped → the end stopped: sent as stopped
EVENT   Triage/DraftBriefStopped: draftBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftHumanBriefStopped: draftHumanBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftNotesStopped: draftNotesStopped → the end stopped: sent as stopped
EVENT   Triage/DraftProgressStopped: draftProgressStopped → the end stopped: sent as stopped
EVENT   Triage/DraftImplementedStopped: draftImplementedStopped → the end stopped: sent as stopped
EVENT   Triage/DraftBugRejectionStopped: draftBugRejectionStopped → the end stopped: sent as stopped
EVENT   Triage/DraftEnhancementRejectionStopped: draftEnhancementRejectionStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyStopped: applyStopped → the end stopped: sent as stopped
EVENT   Triage/KeepInTriageStopped: keepInTriageStopped → the end stopped: sent as stopped
EVENT   Triage/CloseItemStopped: closeItemStopped → the end stopped: sent as stopped
EVENT   Triage/CloseEnhancementStopped: closeEnhancementStopped → the end stopped: sent as stopped
```

## Findings

None is open. The compiler dropped 13 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-triage` | `notTriage` | the shortest route to the end `notTriage` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `pick-picked` | `readyForAgent` | `Pick` sends `picked` back to `ReadItem` once |
| `settle-outcome-settled` | `readyForAgent` | `Settle` sends `outcomeSettled` back to `Transition` once |
| `grill-request-shaped` | `readyForAgent` | `Grill` sends `requestShaped` back to `Settle` twice, the second round with the same answers |
| `answer-questions-answered` | `readyForAgent` | `AnswerQuestions` sends `answered` back to `Grill` twice, the second round with the same answers |
| `confirm-unusual-choose-again` | `readyForAgent` | `ConfirmUnusual` sends `chooseAgain` back to `Direct` twice, the second round with the same answers |
| `draft-progress-progress-drafted` | `needsTriage` | `DraftProgress` sends `progressDrafted` back to `KeepInTriage` once |
| `draft-progress-no-progress` | `needsTriage` | `DraftProgress` sends `noProgress` back to `KeepInTriage` once |
| `read-request-revised` | `nothingToDo` | the check sends a malformed answer back once: `ReadRequest`, `ListAttention` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `readyForAgent` | the check sends a malformed answer back once: `ReadItem`, `Gather`, `DraftBrief`, `Apply` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `KeepInTriage` |
| `draft-implemented-revised` | `wontfix` | the check sends a malformed answer back once: `DraftImplemented`, `CloseItem` |
| `draft-bug-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftBugRejection` |
| `draft-enhancement-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftEnhancementRejection`, `CloseEnhancement` |
| `read-request-check-failed` | `stopped` | `ReadRequest` sends `checkFailed` |
| `read-request-failed` | `stopped` | `ReadRequest` sends `failed` |
| `list-attention-stopped` | `stopped` | `ListAttention` sends `stopped` |
| `list-attention-check-failed` | `stopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `stopped` | `ListAttention` sends `failed` |
| `list-ready-nothing-to-do` | `nothingToDo` | `ListReady` sends `nothingToDo` |
| `list-ready-stopped` | `stopped` | `ListReady` sends `stopped` |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `resolve-conflict-cancelled` | `cancelled` | `ResolveConflict` sends `cancelled`, declined |
| `confirm-override-cancelled` | `cancelled` | `ConfirmOverride` sends `cancelled`, declined |
| `gather-already-built` | `readyForAgent` | `Gather` sends `alreadyBuilt` |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `stopped` | `Gather` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-insufficient-detail` | `readyForAgent` | `Verify` sends `insufficientDetail` |
| `verify-stopped` | `stopped` | `Verify` sends `stopped` |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `grill-check-failed` | `stopped` | `Grill` sends `checkFailed` |
| `grill-failed` | `stopped` | `Grill` sends `failed` |
| `answer-questions-cancelled` | `cancelled` | `AnswerQuestions` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `draft-brief-check-failed` | `stopped` | `DraftBrief` sends `checkFailed` |
| `draft-brief-failed` | `stopped` | `DraftBrief` sends `failed` |
| `draft-human-brief-check-failed` | `stopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `draft-implemented-check-failed` | `stopped` | `DraftImplemented` sends `checkFailed` |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` |
| `draft-bug-rejection-check-failed` | `stopped` | `DraftBugRejection` sends `checkFailed` |
| `draft-bug-rejection-failed` | `stopped` | `DraftBugRejection` sends `failed` |
| `draft-enhancement-rejection-check-failed` | `stopped` | `DraftEnhancementRejection` sends `checkFailed` |
| `draft-enhancement-rejection-failed` | `stopped` | `DraftEnhancementRejection` sends `failed` |
| `apply-stopped` | `stopped` | `Apply` sends `stopped` |
| `apply-check-failed` | `stopped` | `Apply` sends `checkFailed` |
| `apply-failed` | `stopped` | `Apply` sends `failed` |
| `keep-in-triage-stopped` | `stopped` | `KeepInTriage` sends `stopped` |
| `keep-in-triage-check-failed` | `stopped` | `KeepInTriage` sends `checkFailed` |
| `keep-in-triage-failed` | `stopped` | `KeepInTriage` sends `failed` |
| `close-item-stopped` | `stopped` | `CloseItem` sends `stopped` |
| `close-item-check-failed` | `stopped` | `CloseItem` sends `checkFailed` |
| `close-item-failed` | `stopped` | `CloseItem` sends `failed` |
| `close-enhancement-stopped` | `stopped` | `CloseEnhancement` sends `stopped` |
| `close-enhancement-check-failed` | `stopped` | `CloseEnhancement` sends `checkFailed` |
| `close-enhancement-failed` | `stopped` | `CloseEnhancement` sends `failed` |
| `confirm-override-confirmed-arm-1` | `readyForAgent` | `ConfirmOverride` sends `confirmed` by the arm 1 of its condition: `vars.state != "wontfix"` |
| `confirm-override-confirmed-sets-2` | `readyForAgent` | `ConfirmOverride` sets `maintainerNote` where not `has(answer.note)` |
| `direct-verify-asked-sets-2` | `readyForAgent` | `Direct` sets `maintainerNote` where not `has(answer.note)` |
| `direct-outcome-chosen-sets` | `readyForAgent` | `Direct` sets `maintainerNote` where `has(answer.note)` |
| `direct-outcome-chosen-sets-2` | `readyForAgent` | `Direct` sets `maintainerNote` where not `has(answer.note)` |
| `settle-grill-asked-sets` | `readyForAgent` | `Settle` sets `maintainerNote` where `has(answer.note)` |
| `settle-grill-asked-sets-2` | `readyForAgent` | `Settle` sets `maintainerNote` where not `has(answer.note)` |
| `outcome-human-brief-due-ready-for-human` | `readyForHuman` | `Outcome` sends `humanBriefDue`, then the end `readyForHuman` |
| `outcome-notes-due-needs-info` | `needsInfo` | `Outcome` sends `notesDue`, then the end `needsInfo` |
| `confirm-override-confirmed-arm-2-agent-brief-due-implemented-due` | `wontfix` | `ConfirmOverride` sends `confirmed` by the arm 2 of its condition: `(answer.wontfixWhy != "none" && answer.wantsComment == "yes")`; there `Outcome` sends `agentBriefDue`; there `Outcome` sends `implementedDue` |
| `as-given` | `readyForAgent` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `answer-questions-answered-asked-again` | `readyForAgent` | `AnswerQuestions` sends `answered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerQuestions` (speculative) |

Notes:
- the form that gives currentState takes no "unlabeled"
- path ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path draft-human-brief-human-brief-drafted dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-notes-notes-drafted dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-human-brief-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-notes-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path confirm-override-confirmed-arm-2 dropped: not realizable by the generated data (Outcome sends agentBriefDue, not noCommentDue)
- path state-conflict-conflicting-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path state-conflict-conflicting-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path transition-unusual-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path transition-unusual-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path outcome-human-brief-due-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path outcome-notes-due-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `verify-skip` | Which items skip the verification? | The maintainer says so when giving direction; an already implemented item is proposed to skip it. (The text puts verification after 'Wait for direction', and there is usually no claim left to check once the behaviour is found to exist.) | assume | Direct: the field direction, pre-filled with apply when alreadyImplemented, else verify |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may stop while the run waits at Pick. The run ends as cancelled with nothing more written; showing what needs attention only reads the tracker, so there is no work in progress to undo. This is practice, not text: 'override at any time' is about state transitions. | fact | Pick: nonePicked leads to the end cancelled |
| `grill-need` | Who decides that a request needs grilling? | The maintainer, on reading the verification; the agent may recommend it. (Grilling takes the maintainer's time and the process is steered by their direction.) | assume | Settle: the answer grillAsked; Verify's brief has the agent say whether it recommends grilling |
| `enter-triage` | Is needs-triage put on an unlabeled item, or an answered needs-info one, as soon as its triage starts? | Only when the maintainer directs it. (The steps change nothing on the tracker before 'Wait for direction', and 'needs-triage: apply the role' is listed among the outcomes.) | assume | No step labels the item before Direct; needs-triage is a state the maintainer chooses in Direct or Settle, applied by KeepInTriage |
| `unusual-refused` | Where does the triage go when the maintainer does not confirm an unusual transition? | Back to the maintainer's direction, to choose another state. (A refusal means that transition is not made, and the item still needs an outcome.) | assume | ConfirmUnusual: chooseAgain leads to Direct |
| `override-comment` | On a quick override to a state other than ready-for-agent, is the state's comment posted? | The maintainer says so when confirming; a wontfix always gets its comment. (The text says 'Confirm what you're about to do (role changes, comment, close), then act', and each wontfix path carries an explanation or pointer.) | assume | ConfirmOverride: the field wantsComment, which must be yes for a wontfix; Outcome routes on it |
| `tracker-down` | What happens when the tracker refuses or cannot be reached? | The run stops and tells the maintainer at which step, including anything already written to the tracker. (The text is silent; a clear report keeps half-applied changes from going unnoticed.) | assume | The outcome trackerDown of every step reaching the tracker, whose notice names the step and what was written, and the end stopped |

## Outside systems and their fakes

- tracker: The project's issue tracker, reached with the gh command. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository on disk: its code, glossary, ADRs, the .out-of-scope/ knowledge base and the tracker config. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repoDir`.
- reference docs: The skill's reference documents: AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `skillDir`.

## Departures (what the model cannot express)

- The maintainer overrides the state at each form of the triage, not in the middle of an agent's work: The model takes a person's word only where a step waits for it; every form on the way to an outcome lets them choose any state, and a new run overrides a finished one. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- The .out-of-scope/, GLOSSARY.md and ADR edits stay in the working tree of repoDir, uncommitted: The source asks to write them and says nothing of a commit. (source: "write to `.out-of-scope/`")
- The label mapping and the tracker config are docs/agents/triage-labels.md and docs/agents/issue-tracker.md in the repository: The source says they are provided without saying where. (source: "The mapping should have been provided to you")
- A claim that failed verification goes to the maintainer with the report, who settles the state: The source names the result but no state for it. (source: "Report what happened")
- Triage resumes from the notes on the tracker in a new run: The item, its comments and prior notes are read afresh each time, so an earlier run's files are not needed. (source: "If prior triage notes exist on the issue or PR, read them")
- After a full triage, a move from unlabeled, or from needs-info once the reporter replied, is not flagged as unusual; a quick override from there still is: needs-triage is no longer set on the tracker before the direction, and the evaluation it stands for has just been done; on an override it has not. (source: "an unlabeled issue normally goes to `needs-triage` first")

## Out of scope

- The skill's front matter (its name, description and disable-model-invocation): It configures the source's own runtime, not the process. (source: "disable-model-invocation: true")
- Running /setup-matt-pocock-skills: The source only has the user told to run it; it is another skill, after this run's end. (source: "tell the user to run `/setup-matt-pocock-skills`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/ReadRequest` | triager | small | low | `itemAsked`, `overrideAsked`, `attentionAsked`, `readyAsked`, `setupMissing`, `notTriage` |
| `Triage/ListAttention` | triager | small | medium | `attentionListed`, `nothingWaiting`, `trackerDown` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `noneReady`, `trackerDown` |
| `Triage/ReadItem` | triager | small | medium | `itemRead`, `itemMissing`, `trackerDown` |
| `Triage/Gather` | triager | normal | high | `contextGathered`, `alreadyBuilt` |
| `Triage/Verify` | triager | normal | high | `claimConfirmed`, `claimFailed`, `insufficientDetail`, `trackerDown` |
| `Triage/Grill` | triager | normal | high | `roundAsked`, `requestShaped` |
| `Triage/DraftBrief` | triager | normal | medium | `briefDrafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftProgress` | triager | normal | medium | `progressDrafted`, `noProgress` |
| `Triage/DraftImplemented` | triager | normal | medium | `pointerDrafted` |
| `Triage/DraftBugRejection` | triager | normal | medium | `explanationDrafted` |
| `Triage/DraftEnhancementRejection` | triager | normal | medium | `rejectionRecorded` |
| `Triage/Apply` | triager | small | low | `agentReady`, `humanReady`, `infoAsked`, `trackerDown` |
| `Triage/KeepInTriage` | triager | small | low | `keptInTriage`, `trackerDown` |
| `Triage/CloseItem` | triager | small | low | `itemClosed`, `trackerDown` |
| `Triage/CloseEnhancement` | triager | small | low | `enhancementClosed`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3754 lines of JSON; 1 process(es), 47 leaves (18 agent), 51 states with composites;
- library: 134 generated files, 28680 lines; 91 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: ReadRequest (repoDir, request)
  Triage_agent-->>Triage: ReadRequest_rounds, labels, mode, notice, number, prsInScope, state
  Note over Triage: Look
  Triage->>Triage_agent: ReadItem (item.md, labels, number, repo, repoDir, sentReadItem)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, currentState, itemKind, notice, reporter, reporterReplied, sentReadItem, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Triage->>Triage_agent: ListAttention (overview.md, labels, prsInScope, repo, repoDir, sentListAttention)
  Triage_agent-->>Triage: overview.md, ListAttention_rounds, listedItems, notice, sentListAttention, sentListReady
  Triage->>Triage_agent: ListReady (overview.md, labels, prsInScope, repo, sentListReady)
  Triage_agent-->>Triage: overview.md, ListReady_rounds, listedItems, notice, sentListAttention, sentListReady
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>role_maintainer: ConfirmOverride: asks confirmOverride
  role_maintainer-->>Triage: answers confirmOverride
  Triage->>Triage_agent: Gather (context.md, item.md, recommendation.md, itemKind, repoDir, reporterReplied, sentGather, sentGather2)
  Triage_agent-->>Triage: context.md, recommendation.md, Gather_rounds, alreadyImplemented, category, implementedAt, recommendedState, sentGather, sentGather2
  Note over Triage: ApplyOutcome
  Triage->>Triage_agent: Apply (comment.md, category, itemKind, labels, number, repo, state, wantsComment)
  Triage_agent-->>Triage: Apply_rounds, appliedCategory, appliedState, commentUrl, notice
  Triage->>Triage_agent: KeepInTriage (comment.md, category, itemKind, labels, number, repo, wantsComment)
  Triage_agent-->>Triage: KeepInTriage_rounds, appliedCategory, appliedState, commentUrl, notice
  Triage->>Triage_agent: DraftBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, itemKind, maintainerNote, sentDraftBrief, skillDir)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, itemKind, maintainerNote, sentDraftHumanBrief, skillDir)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, maintainerNote, reporter, sentDraftNotes)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, item.md, implementedAt, maintainerNote, repoDir, sentDraftImplemented)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, implementedAt, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress
  Triage->>Triage_agent: DraftBugRejection (comment.md, context.md, grilling.md, item.md, verification.md, maintainerNote, sentDraftBugRejection)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress
  Triage->>Triage_agent: DraftEnhancementRejection (comment.md, context.md, grilling.md, item.md, verification.md, maintainerNote, number, repo, repoDir, sentDraftEnhancementRejection, skillDir)
  Triage_agent-->>Triage: comment.md, DraftEnhancementRejection_rounds, outOfScopeFile, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, maintainerNote, sentDraftProgress)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, sentDraftBrief, sentDraftBugRejection, sentDraftEnhancementRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftProgress, wantsComment
  Triage->>Triage_agent: CloseItem (comment.md, category, itemKind, labels, number, repo)
  Triage_agent-->>Triage: CloseItem_rounds, appliedCategory, appliedState, closed, commentUrl, notice
  Triage->>Triage_agent: CloseEnhancement (comment.md, category, itemKind, labels, number, outOfScopeFile, repo)
  Triage_agent-->>Triage: CloseEnhancement_rounds, appliedCategory, appliedState, closed, commentUrl, notice
  Note over Triage: again: Apply —failed→ ApplyStopped
  Note over Triage: again: KeepInTriage —failed→ KeepInTriageStopped
  Note over Triage: again: DraftBrief —briefDrafted→ Apply
  Note over Triage: again: DraftBrief —failed→ DraftBriefStopped
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ Apply
  Note over Triage: again: DraftHumanBrief —failed→ DraftHumanBriefStopped
  Note over Triage: again: DraftNotes —notesDrafted→ Apply
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: DraftImplemented —failed→ DraftImplementedStopped
  Note over Triage: again: DraftBugRejection —explanationDrafted→ CloseItem
  Note over Triage: again: DraftBugRejection —failed→ DraftBugRejectionStopped
  Note over Triage: again: DraftEnhancementRejection —failed→ DraftEnhancementRejectionStopped
  Note over Triage: again: DraftProgress —progressDrafted→ KeepInTriage
  Note over Triage: again: DraftProgress —noProgress→ KeepInTriage
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: CloseItem —failed→ CloseItemStopped
  Note over Triage: again: CloseEnhancement —failed→ CloseEnhancementStopped
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: Examine
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, itemKind, number, repo, repoDir, sentVerify)
  Triage_agent-->>Triage: verification.md, Verify_rounds, notice, sentVerify, verdict
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, grillAnswers, grillQuestions, maintainerNote, repoDir, sentGrill)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, grillQuestions, sentGrill
  Triage->>role_maintainer: AnswerQuestions: asks answerQuestions
  role_maintainer-->>Triage: answers answerQuestions
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: Grill —requestShaped→ Settle
  Note over Triage: again: Grill —failed→ GrillStopped
  Note over Triage: again: AnswerQuestions —answered→ Grill
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: again: ReadRequest —overrideAsked→ Look
  Note over Triage: again: ReadRequest —failed→ ReadRequestStopped
  Note over Triage: again: Look —resolved→ Mode
  Note over Triage: again: ListAttention —failed→ ListAttentionStopped
  Note over Triage: again: ListReady —failed→ ListReadyStopped
  Note over Triage: again: Pick —picked→ Look
  Note over Triage: again: Gather —alreadyBuilt→ Direct
  Note over Triage: again: Gather —failed→ GatherStopped
  Note over Triage: again: Examine —outcomeSettled→ Transition
  Note over Triage: again: Transition —usual→ ApplyOutcome
  Note over Triage: again: ConfirmUnusual —proceed→ ApplyOutcome
  Note over Triage: again: ConfirmUnusual —chooseAgain→ Direct
```

