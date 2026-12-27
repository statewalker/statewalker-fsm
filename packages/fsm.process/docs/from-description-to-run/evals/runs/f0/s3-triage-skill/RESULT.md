# RESULT

**Unverified**: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3388 lines) into 136 files (22121 lines). 87 generated path(s) pass; 11 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Triage/process.fsm.json: Direct.saveAsked "The maintainer stopped the triage and asked to save the drafts as triage notes." joins two facts ("and asked"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Settle.saveAsked "The maintainer stopped the triage and asked to save the drafts as triage notes." joins two facts ("and asked"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: AnswerRound.saveAsked "The maintainer stopped the triage and asked to save the drafts as triage notes." joins two facts ("and asked"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Unusual.saveAsked "The maintainer stopped the triage and asked to save the drafts as triage notes." joins two facts ("and asked"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Triage 177 pairs, 80 covering routes; 29 ms)
cases: ok (38 table leaves, 36744 cases, 75 from cases.json; 2256 ms)
  paths-needed: 26 crossings, 26 covered, 0 no path checks; keep 2 of 88 paths: apply-needs-triage-system-refused, real-ready-for-agent
  branches: 14 decision branches, 12 taken by a path
  BRANCH      Triage/Transition:unusual: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Triage/Transition:usual: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       apply-needs-triage-check-failed (blocked)
PASS       apply-needs-triage-failed (blocked)
PASS       apply-needs-triage-system-refused (blocked)
PASS       ask-brief-brief-wanted (readyForAgent)
PASS       ask-brief-stopped (cancelled)
PASS       attention-check-failed (blocked)
PASS       attention-failed (blocked)
PASS       attention-system-refused (blocked)
PASS       blocked (blocked)
PASS       cancelled (cancelled)
PASS       close-check-failed (blocked)
PASS       close-failed (blocked)
PASS       close-system-refused (blocked)
PASS       confirm-override-stopped (cancelled)
PASS       direct-stopped (cancelled)
PASS       draft-human-brief-check-failed (blocked)
PASS       draft-human-brief-failed (blocked)
PASS       draft-human-brief-revised (readyForHuman)
PASS       draft-human-brief-system-refused (blocked)
PASS       draft-implemented-check-failed (blocked)
PASS       draft-implemented-failed (blocked)
PASS       draft-implemented-revised (wontfix)
PASS       draft-implemented-system-refused (blocked)
PASS       draft-notes-check-failed (blocked)
PASS       draft-notes-failed (blocked)
PASS       draft-notes-revised (needsInfo)
PASS       draft-progress-check-failed (blocked)
PASS       draft-progress-failed (blocked)
PASS       draft-progress-nothing-to-note (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       draft-rejection-check-failed (blocked)
PASS       draft-rejection-failed (blocked)
PASS       draft-rejection-revised (wontfix)
PASS       enter-triage-check-failed (blocked)
PASS       enter-triage-failed (blocked)
PASS       enter-triage-system-refused (blocked)
PASS       gather-check-failed (blocked)
PASS       gather-failed (blocked)
PASS       gather-system-refused (blocked)
PASS       interpret-list-asked-arm-1 (listed)
PASS       interpret-revised (listed)
PASS       label-for-agent-check-failed (blocked)
PASS       label-for-agent-failed (blocked)
PASS       label-for-agent-system-refused (blocked)
PASS       list-by-state-check-failed (blocked)
PASS       list-by-state-failed (blocked)
PASS       list-by-state-revised (listed)
PASS       list-by-state-system-refused (blocked)
PASS       listed (listed)
PASS       mode-attention-needs-info (needsInfo)
PASS       mode-attention-needs-triage (needsTriage)
PASS       mode-attention-ready-for-human (readyForHuman)
PASS       mode-attention-wontfix (wontfix)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       pick-picked (readyForAgent)
PASS       pick-stopped (cancelled)
PASS       post-human-brief-check-failed (blocked)
PASS       post-human-brief-failed (blocked)
PASS       post-human-brief-system-refused (blocked)
PASS       post-notes-check-failed (blocked)
PASS       post-notes-failed (blocked)
PASS       post-notes-system-refused (blocked)
PASS       read-item-revised (readyForAgent)
PASS       read-item-system-refused (blocked)
PASS       read-item-unmatched (unmatched)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-check-failed (blocked)
PASS       recommend-failed (blocked)
PASS       record-rejection-check-failed (blocked)
PASS       record-rejection-failed (blocked)
PASS       record-rejection-revised (wontfix)
PASS       record-rejection-system-refused (blocked)
PASS       resolve-conflict-override-asked (readyForAgent)
PASS       resolve-conflict-resolved (readyForAgent)
PASS       route-not-in-triage-needs-info (needsInfo)
PASS       route-not-in-triage-needs-triage (needsTriage)
PASS       route-not-in-triage-ready-for-human (readyForHuman)
PASS       route-not-in-triage-wontfix (wontfix)
PASS       route-state-kept-needs-info (needsInfo)
PASS       route-state-kept-needs-triage (needsTriage)
PASS       route-state-kept-ready-for-human (readyForHuman)
PASS       route-state-kept-wontfix (wontfix)
PASS       setup-needed (setupNeeded)
PASS       unmatched (unmatched)
PASS       wontfix (wontfix)
  unproved  Triage: 59 of 177 pair(s) no path's trace takes, each on a covering route: Interpret:failed, ReadItem:failed, ResolveConflict:reask, Interpret:checkFailed, ConfirmOverride:reask, ReadItem:checkFailed, Pick:reask, AskBrief:reask, DraftBrief:systemRefused, DraftBrief:revise, DraftBrief:failed, Direct:verifyAsked …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Triage/Direct: no generated path sends verifyAsked, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Verify: no generated path sends claimConfirmed, claimFailed, detailMissing, systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Settle: no generated path sends settled, grillAsked, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Grill: no generated path sends shaped, roundAsked, systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/AnswerRound: no generated path sends roundAnswered, grillingEnded, overrideAsked, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Transition: no generated path sends unusual, usual: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Unusual: no generated path sends transitionConfirmed, chooseAgain, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/DraftBrief: no generated path sends systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/PostBrief: no generated path sends systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/DraftStopNotes: no generated path sends stopNotesDrafted: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/PostStopNotes: no generated path sends stopNotesPosted, systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
PHASE   Triage/Evaluate: dissolved into its parent: it shares 3 cell(s) inside while 15 cross it (a composite groups states that share cells)
PHASE   Triage/Grilling: dissolved into its parent: it shares 1 cell(s) inside while 9 cross it (a composite groups states that share cells)
PHASE   Triage/Apply: dissolved into its parent: its steps share no cell of their own (14 cross it) (a composite groups states that share cells)
PHASE   Triage/SaveDrafts: dissolved into its parent: its steps share no cell of their own (13 cross it) (a composite groups states that share cells)
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Attention: noneWaiting → the end listed: sent as listed
EVENT   Triage/ListByState: stateListed → the end listed: sent as listed
EVENT   Triage/ReadItem: noSuchItem → the end unmatched: sent as unmatched
EVENT   Triage/LabelForAgent: labelledForAgent → the end readyForAgent: sent as readyForAgent
EVENT   Triage/PostBrief: briefPosted → the end readyForAgent: sent as readyForAgent
EVENT   Triage/PostHumanBrief: humanBriefPosted → the end readyForHuman: sent as readyForHuman
EVENT   Triage/PostNotes: notesPosted → the end needsInfo: sent as needsInfo
EVENT   Triage/Close: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/ApplyNeedsTriage: keptInTriage → the end needsTriage: sent as needsTriage
EVENT   Triage/ReportFailure: failureReported → the end blocked: sent as blocked
EVENT   Triage/ReportStop: stopReported → the end cancelled: sent as cancelled
```

## Findings

- writer `cover:Triage/Direct`: no generated path sends verifyAsked, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/Verify`: no generated path sends claimConfirmed, claimFailed, detailMissing, systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/Settle`: no generated path sends settled, grillAsked, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/Grill`: no generated path sends shaped, roundAsked, systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/AnswerRound`: no generated path sends roundAnswered, grillingEnded, overrideAsked, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/Transition`: no generated path sends unusual, usual: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/Unusual`: no generated path sends transitionConfirmed, chooseAgain, saveAsked: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/DraftBrief`: no generated path sends systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/PostBrief`: no generated path sends systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/DraftStopNotes`: no generated path sends stopNotesDrafted: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- writer `cover:Triage/PostStopNotes`: no generated path sends stopNotesPosted, systemRefused: give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- owner `cancel-anytime:Triage.ends.?`: the source allows a cancel at any point, but 8 waiting steps cannot end the run there (Triage/Pick, Triage/ResolveConflict, Triage/Direct, Triage/Settle, Triage/AnswerRound, Triage/Unusual, …): may it happen while they wait, and what happens to the work in progress?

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
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `unmatched` | `unmatched` | the shortest route to the end `unmatched` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `blocked` | `blocked` | the shortest route to the end `blocked` |
| `attention-system-refused` | `blocked` | `Attention` sends `systemRefused` back to `ReportFailure` once |
| `attention-check-failed` | `blocked` | `Attention` sends `checkFailed` back to `ReportFailure` once |
| `attention-failed` | `blocked` | `Attention` sends `failed` back to `ReportFailure` once |
| `pick-picked` | `readyForAgent` | `Pick` sends `picked` back to `ReadItem` once |
| `pick-stopped` | `cancelled` | `Pick` sends `stopped` back to `ReportStop` once |
| `list-by-state-system-refused` | `blocked` | `ListByState` sends `systemRefused` back to `ReportFailure` once |
| `list-by-state-check-failed` | `blocked` | `ListByState` sends `checkFailed` back to `ReportFailure` once |
| `list-by-state-failed` | `blocked` | `ListByState` sends `failed` back to `ReportFailure` once |
| `resolve-conflict-resolved` | `readyForAgent` | `ResolveConflict` sends `resolved` back to `Route` once |
| `enter-triage-system-refused` | `blocked` | `EnterTriage` sends `systemRefused` back to `ReportFailure` once |
| `enter-triage-check-failed` | `blocked` | `EnterTriage` sends `checkFailed` back to `ReportFailure` once |
| `enter-triage-failed` | `blocked` | `EnterTriage` sends `failed` back to `ReportFailure` once |
| `gather-system-refused` | `blocked` | `Gather` sends `systemRefused` back to `ReportFailure` once |
| `gather-check-failed` | `blocked` | `Gather` sends `checkFailed` back to `ReportFailure` once |
| `gather-failed` | `blocked` | `Gather` sends `failed` back to `ReportFailure` once |
| `recommend-check-failed` | `blocked` | `Recommend` sends `checkFailed` back to `ReportFailure` once |
| `recommend-failed` | `blocked` | `Recommend` sends `failed` back to `ReportFailure` once |
| `direct-stopped` | `cancelled` | `Direct` sends `stopped` back to `ReportStop` once |
| `ask-brief-stopped` | `cancelled` | `AskBrief` sends `stopped` back to `ReportStop` once |
| `label-for-agent-system-refused` | `blocked` | `LabelForAgent` sends `systemRefused` back to `ReportFailure` once |
| `label-for-agent-check-failed` | `blocked` | `LabelForAgent` sends `checkFailed` back to `ReportFailure` once |
| `label-for-agent-failed` | `blocked` | `LabelForAgent` sends `failed` back to `ReportFailure` once |
| `draft-human-brief-system-refused` | `blocked` | `DraftHumanBrief` sends `systemRefused` back to `ReportFailure` once |
| `draft-human-brief-check-failed` | `blocked` | `DraftHumanBrief` sends `checkFailed` back to `ReportFailure` once |
| `draft-human-brief-failed` | `blocked` | `DraftHumanBrief` sends `failed` back to `ReportFailure` once |
| `post-human-brief-system-refused` | `blocked` | `PostHumanBrief` sends `systemRefused` back to `ReportFailure` once |
| `post-human-brief-check-failed` | `blocked` | `PostHumanBrief` sends `checkFailed` back to `ReportFailure` once |
| `post-human-brief-failed` | `blocked` | `PostHumanBrief` sends `failed` back to `ReportFailure` once |
| `draft-notes-check-failed` | `blocked` | `DraftNotes` sends `checkFailed` back to `ReportFailure` once |
| `draft-notes-failed` | `blocked` | `DraftNotes` sends `failed` back to `ReportFailure` once |
| `post-notes-system-refused` | `blocked` | `PostNotes` sends `systemRefused` back to `ReportFailure` once |
| `post-notes-check-failed` | `blocked` | `PostNotes` sends `checkFailed` back to `ReportFailure` once |
| `post-notes-failed` | `blocked` | `PostNotes` sends `failed` back to `ReportFailure` once |
| `draft-implemented-system-refused` | `blocked` | `DraftImplemented` sends `systemRefused` back to `ReportFailure` once |
| `draft-implemented-check-failed` | `blocked` | `DraftImplemented` sends `checkFailed` back to `ReportFailure` once |
| `draft-implemented-failed` | `blocked` | `DraftImplemented` sends `failed` back to `ReportFailure` once |
| `draft-rejection-check-failed` | `blocked` | `DraftRejection` sends `checkFailed` back to `ReportFailure` once |
| `draft-rejection-failed` | `blocked` | `DraftRejection` sends `failed` back to `ReportFailure` once |
| `record-rejection-system-refused` | `blocked` | `RecordRejection` sends `systemRefused` back to `ReportFailure` once |
| `record-rejection-check-failed` | `blocked` | `RecordRejection` sends `checkFailed` back to `ReportFailure` once |
| `record-rejection-failed` | `blocked` | `RecordRejection` sends `failed` back to `ReportFailure` once |
| `close-system-refused` | `blocked` | `Close` sends `systemRefused` back to `ReportFailure` once |
| `close-check-failed` | `blocked` | `Close` sends `checkFailed` back to `ReportFailure` once |
| `close-failed` | `blocked` | `Close` sends `failed` back to `ReportFailure` once |
| `draft-progress-check-failed` | `blocked` | `DraftProgress` sends `checkFailed` back to `ReportFailure` once |
| `draft-progress-failed` | `blocked` | `DraftProgress` sends `failed` back to `ReportFailure` once |
| `apply-needs-triage-system-refused` | `blocked` | `ApplyNeedsTriage` sends `systemRefused` back to `ReportFailure` once |
| `apply-needs-triage-check-failed` | `blocked` | `ApplyNeedsTriage` sends `checkFailed` back to `ReportFailure` once |
| `apply-needs-triage-failed` | `blocked` | `ApplyNeedsTriage` sends `failed` back to `ReportFailure` once |
| `interpret-revised` | `listed` | the check sends a malformed answer back once: `Interpret`, `Attention` |
| `list-by-state-revised` | `listed` | the check sends a malformed answer back once: `ListByState` |
| `read-item-revised` | `readyForAgent` | the check sends a malformed answer back once: `ReadItem`, `LabelForAgent` |
| `draft-human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `DraftHumanBrief`, `PostHumanBrief` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `PostNotes` |
| `draft-implemented-revised` | `wontfix` | the check sends a malformed answer back once: `DraftImplemented`, `Close` |
| `draft-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `DraftRejection` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress`, `ApplyNeedsTriage` |
| `read-item-unmatched` | `unmatched` | `ReadItem` sends `unmatched` |
| `read-item-system-refused` | `blocked` | `ReadItem` sends `systemRefused` |
| `resolve-conflict-override-asked` | `readyForAgent` | `ResolveConflict` sends `overrideAsked` |
| `confirm-override-stopped` | `cancelled` | `ConfirmOverride` sends `stopped`, declined |
| `ask-brief-brief-wanted` | `readyForAgent` | `AskBrief` sends `briefWanted` |
| `draft-progress-nothing-to-note` | `needsTriage` | `DraftProgress` sends `nothingToNote` |
| `interpret-list-asked-arm-1` | `listed` | `Interpret` sends `listAsked` by the arm 1 of its check: `outputs.list == "attention"` |
| `mode-attention-ready-for-human` | `readyForHuman` | `Mode` sends `attention`, then the end `readyForHuman` |
| `mode-attention-needs-info` | `needsInfo` | `Mode` sends `attention`, then the end `needsInfo` |
| `mode-attention-wontfix` | `wontfix` | `Mode` sends `attention`, then the end `wontfix` |
| `mode-attention-needs-triage` | `needsTriage` | `Mode` sends `attention`, then the end `needsTriage` |
| `route-not-in-triage-ready-for-human` | `readyForHuman` | `Route` sends `notInTriage`, then the end `readyForHuman` |
| `route-not-in-triage-needs-info` | `needsInfo` | `Route` sends `notInTriage`, then the end `needsInfo` |
| `route-not-in-triage-wontfix` | `wontfix` | `Route` sends `notInTriage`, then the end `wontfix` |
| `route-not-in-triage-needs-triage` | `needsTriage` | `Route` sends `notInTriage`, then the end `needsTriage` |
| `route-state-kept-ready-for-human` | `readyForHuman` | `Route` sends `stateKept`, then the end `readyForHuman` |
| `route-state-kept-needs-info` | `needsInfo` | `Route` sends `stateKept`, then the end `needsInfo` |
| `route-state-kept-wontfix` | `wontfix` | `Route` sends `stateKept`, then the end `wontfix` |
| `route-state-kept-needs-triage` | `needsTriage` | `Route` sends `stateKept`, then the end `needsTriage` |

Notes:
- path direct-override-asked dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path verify-system-refused dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path verify-check-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path verify-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path settle-save-asked dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path settle-stopped dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path grill-shaped dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path grill-shaped-once dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path grill-system-refused dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path grill-check-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path grill-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path answer-round-round-answered dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path answer-round-round-answered-once dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path answer-round-grilling-ended dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path answer-round-grilling-ended-once dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path answer-round-save-asked dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path answer-round-stopped dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path unusual-transition-confirmed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path unusual-choose-again dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path unusual-choose-again-once dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path unusual-save-asked dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path unusual-stopped dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path draft-brief-system-refused dropped: not realizable by the generated data (ConfirmOverride sends agentMoveConfirmed, not moveConfirmed)
- path draft-brief-check-failed dropped: not realizable by the generated data (ConfirmOverride sends agentMoveConfirmed, not moveConfirmed)
- path draft-brief-failed dropped: not realizable by the generated data (ConfirmOverride sends agentMoveConfirmed, not moveConfirmed)
- path post-brief-system-refused dropped: not realizable by the generated data (ConfirmOverride sends agentMoveConfirmed, not moveConfirmed)
- path post-brief-check-failed dropped: not realizable by the generated data (ConfirmOverride sends agentMoveConfirmed, not moveConfirmed)
- path post-brief-failed dropped: not realizable by the generated data (ConfirmOverride sends agentMoveConfirmed, not moveConfirmed)
- path draft-stop-notes-check-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path draft-stop-notes-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path post-stop-notes-system-refused dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path post-stop-notes-check-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path post-stop-notes-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path enter-triage-revised dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path verify-revised dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path grill-revised dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path draft-stop-notes-revised dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path verify-claim-failed dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path verify-detail-missing dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path route-not-in-triage-arm-1 dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path route-not-in-triage-arm-2 dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-unusual-ready-for-human dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-unusual-needs-info dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-unusual-wontfix dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-unusual-needs-triage dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-usual-ready-for-human dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-usual-needs-info dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-usual-wontfix dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")
- path transition-usual-needs-triage dropped: not realizable by the generated data (Direct: the form's category takes no "bug (edited)")

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `redundantRequest` | When the redundancy check finds the request already implemented, is the item closed at once, or does the maintainer still give direction first? | The maintainer gives direction first. Step 2 says to tell the maintainer the recommendation, "including whether it's already implemented", and "Wait for direction." The `wontfix` and closing in step 5 follow that direction. | fact | Recommend proposes wontfix-implemented; Direct waits for the maintainer; only then the outcome is applied (ByTarget → DraftImplemented → Close). |
| `agent-failure:Triage.steps[Interpret,Attention,ListByState,ReadItem,EnterTriage,Gather,Verify,Grill,LabelForAgent,DraftBrief,PostBrief,DraftHumanBrief,PostHumanBrief,PostNotes,DraftImplemented,RecordRejection,Close,ApplyNeedsTriage].next.failed` | when an agent step of Triage fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Interpret (after acting on repository); Attention (after acting on tracker, repository); ListByState (after acting on tracker, repository); ReadItem (after acting on tracker, repository); EnterTriage (after acting on tracker, repository); Gather (after acting on repository); … | Ending the run as failed is acceptable for each step, provided the maintainer is told which step failed and what had already been done (labels applied, comments posted, items closed, files written). Nothing is rolled back and no separate hand-off is needed, because the tracker holds the state and a later `/triage` can resume from it. A claim that cannot be reproduced or lacks detail is not a failure: it is a verification result to report ("confirmed (with code path), failed, or insufficient detail"). | assume | Every agent step routes failed and checkFailed to ReportFailure, whose report.md names the step (underway) and what was done, then the end blocked; Verify's claimFailed and detailMissing go to Settle. |
| `skipVerification` | May the maintainer's direction settle the outcome at once, without the claim being verified? | Yes, the maintainer may skip verification. The text says "The maintainer can override at any time", and for a quick state override to "trust them and apply the role directly". Without such an explicit override, the claim is verified before any grilling. | fact | Direct: the action apply is an override, confirmed at ConfirmOverride, without Verify; Grilling is reached only from Settle, after Verify. |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may stop while the run waits for them to pick an item, and the run then ends cancelled. Anything already written to the tracker or repository stays as it is, with no rollback, and the maintainer is told what was done. This is practice: the text says only that "The maintainer can override at any time". | assume | Pick's decline, as every form's, goes to ReportStop, which writes report.md, then the end cancelled. |
| `whoDecidesGrilling` | After verification, who decides whether the request needs grilling and which outcome applies? | The maintainer, shown the verification. The agent recommends a category, a state and whether grilling is needed, but the text says to "Wait for direction" and "The maintainer can override at any time". Applying that direction rule after verification is practice. | fact | Recommend returns category, target and grillingAdvice; Settle shows the verification and the advice, and the maintainer chooses. |
| `commentReview` | Does the maintainer review a drafted comment (brief, triage notes, closing comment) before it is posted? | No, it is posted once drafted. The text says simply "post an agent brief comment" and adds no approval gate after the maintainer has given direction. On a quick override, the maintainer is first told what will be done ("role changes, comment, close"), as the text requires. | assume | Each draft step goes straight to its posting step; ConfirmOverride's message says the role change, comment and close. |
| `overrideComment` | On a quick override to a state other than ready-for-agent, is that outcome's comment (human brief, triage notes, closing comment) written too? | Yes, the same comment as after a full triage: "Confirm what you're about to do (role changes, comment, close), then act." The exceptions are those the text gives. For `ready-for-agent` without grilling, ask whether they want a brief. For `needs-triage`, the comment stays optional. An enhancement rejection still gets its `.out-of-scope/` entry. | fact | ConfirmOverride → Apply, the same phase as after a full triage; AskBrief for ready-for-agent; DraftProgress for needs-triage; RecordRejection for a rejected enhancement. |
| `waitForReporter` | After triage notes are posted, does the run wait for the reporter's reply, or end and leave the reply to a later request? | It ends, and a later request resumes the item. The text provides for this under "Resuming a previous session" and in the attention bucket "`needs-info` with reporter activity since the last triage notes". Not holding a run open for the reporter is also normal practice. | fact | PostNotes → the end needsInfo; a later run reads reporterActivity in ReadItem, and Route sends the item to EnterTriage. |
| `enterTriageLabel` | When the triage of an unlabeled item starts, is needs-triage put on the tracker at once, before the maintainer's direction? | Yes, at once, when a full triage of an unlabeled item starts. The text says "an unlabeled issue normally goes to `needs-triage` first", and that state marks evaluation in progress. A quick state override applies the requested role directly instead. | assume | Route: notInTriage → EnterTriage before Evaluate; overrideAsked is tested first and skips it. |
| `systemRefuses` | What happens when the issue tracker or the repository refuses a step? | The run ends blocked and the maintainer starts again. The report should say what was refused and what had already been done, so that nothing is posted twice. Such refusals are usually permission or configuration problems that an immediate retry will not fix. | assume | The outcome systemRefused of every step reaching the tracker or the repository returns refusal; ReportFailure puts it in report.md, then the end blocked. |
| `cancel-anytime:Triage.ends.?` | the source allows a cancel at any point, but 8 waiting steps cannot end the run there (Triage/Pick, Triage/ResolveConflict, Triage/Direct, Triage/Settle, Triage/AnswerRound, Triage/Unusual, …): may it happen while they wait, and what happens to the work in progress? | Yes. At any waiting step the maintainer may step in, either to set a state themselves or to call the triage off. The quoted line, "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding", is about overriding state transitions and does not itself mention cancelling. An override to a state follows the Quick state override path: confirm what will be done (role changes, comment, close), then act, asking first if the transition looks unusual. A plain stop ends the run with no further labels, comments or closes. Anything already posted, labelled or written to GLOSSARY.md, ADRs or .out-of-scope/ stays, with no rollback. Unposted drafts are dropped unless the maintainer asks to save them as triage notes. The issue keeps its current state and can be resumed later. | assume | Stop: every form's decline (stopped) → ReportStop, which only writes report.md → the end cancelled. Override: Pick, ResolveConflict, Direct and AnswerRound lead to ConfirmOverride, which says what will be done and flags an unusual transition; Settle sets any state, Transition and Unusual asking first; Unusual leads back to Direct; ConfirmOverride lets the state be changed. Drafts: saveAsked at Direct, Settle, AnswerRound and Unusual → SaveDrafts posts them as triage notes, labels unchanged. |

## Outside systems and their fakes

- tracker: The project issue tracker: issues, external pull requests, labels and comments. The repository's tracker config says how to reach it. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's repository: its code, glossary, ADRs, tracker config and .out-of-scope/ knowledge base. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- AGENT-BRIEF.md, OUT-OF-SCOPE.md, the tracker config and the label mapping are documents in the repository, at paths given by parameters: The source links to them without giving their text; the fixtures hold short stand-ins. (source: "how to write durable agent briefs")
- A transition is unusual when the item changes state from anything but needs-triage: The source gives needs-triage as the state every other one is reached from, and does not define unusual. (source: "flag transitions that look unusual and ask before proceeding")
- One run acts on one item; after the buckets the maintainer picks one, and starts again for the next: The source triages a specific issue or PR and does not say to come back to the buckets. (source: "Let the maintainer pick")
- The comment on partial progress is written whenever something was verified or grilled: The source calls it optional without saying who decides. (source: "Optional comment if there's partial progress")
- For an enhancement issue, verifying the claim means checking what it says of today's behaviour: The source says how to verify only a bug and a PR. (source: "check that the claim holds up")
- When the maintainer wants a brief on an override, the triage agent writes it: The skill's agent writes the briefs everywhere else. (source: "ask whether they want to write an agent brief")
- Saving the drafts is offered at the forms of the evaluation (Direct, Settle, AnswerRound, Unusual), not at ConfirmOverride or AskBrief: No draft exists before the evaluation, and an override asked during it comes from a form that offers the save. (source: "The maintainer can override at any time")

## Out of scope

- What the AFK agent or the human does with a ready item: It follows the end of triage. (source: "an agent should take the next step on the diff")
- The skill's front matter: its name and that only the maintainer invokes it: It configures the source's own runtime; the maintainer starts the run. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemAsked`, `listAsked`, `mappingMissing`, `unmatched`, `systemRefused` |
| `Triage/Attention` | triager | small | low | `bucketed`, `noneWaiting`, `systemRefused` |
| `Triage/ListByState` | triager | small | low | `stateListed`, `systemRefused` |
| `Triage/ReadItem` | triager | small | low | `itemRead`, `rolesConflict`, `noSuchItem`, `systemRefused` |
| `Triage/EnterTriage` | triager | small | low | `enteredTriage`, `systemRefused` |
| `Triage/Gather` | triager | normal | medium | `gathered`, `systemRefused` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | high | `claimConfirmed`, `claimFailed`, `detailMissing`, `systemRefused` |
| `Triage/Grill` | triager | normal | high | `shaped`, `roundAsked`, `systemRefused` |
| `Triage/LabelForAgent` | triager | small | low | `labelledForAgent`, `systemRefused` |
| `Triage/DraftBrief` | triager | normal | medium | `briefDrafted`, `systemRefused` |
| `Triage/PostBrief` | triager | small | low | `briefPosted`, `systemRefused` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted`, `systemRefused` |
| `Triage/PostHumanBrief` | triager | small | low | `humanBriefPosted`, `systemRefused` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/PostNotes` | triager | small | low | `notesPosted`, `systemRefused` |
| `Triage/DraftImplemented` | triager | normal | medium | `pointerDrafted`, `systemRefused` |
| `Triage/DraftRejection` | triager | normal | medium | `explanationDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded`, `systemRefused` |
| `Triage/Close` | triager | small | low | `itemClosed`, `systemRefused` |
| `Triage/DraftProgress` | triager | small | low | `progressDrafted`, `nothingToNote` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `keptInTriage`, `systemRefused` |
| `Triage/DraftStopNotes` | triager | normal | medium | `stopNotesDrafted` |
| `Triage/PostStopNotes` | triager | small | low | `stopNotesPosted`, `systemRefused` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3388 lines of JSON; 1 process(es), 38 leaves (24 agent), 39 states with composites;
- library: 136 generated files, 22121 lines; 87 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (labelMapping, repo, request)
  Triage_agent-->>Triage: Interpret_rounds, itemNumber, labelStrings, list, mode, notice, refusal, target, underway
  Triage->>Triage_agent: ReadItem (item.md, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, currentState, itemKind, notice, refusal, reporterActivity, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: Attention (listing.md, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: listing.md, Attention_rounds, refusal
  Triage->>Triage_agent: ListByState (listing.md, labelStrings, repo, request, trackerConfig)
  Triage_agent-->>Triage: listing.md, ListByState_rounds, refusal
  Triage->>role_maintainer: ConfirmOverride: asks confirmOverride
  role_maintainer-->>Triage: answers confirmOverride
  Triage->>Triage_agent: EnterTriage (itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: EnterTriage_rounds, currentState, refusal, triageLabel, underway
  Triage->>Triage_agent: Gather (findings.md, item.md, itemKind, repo)
  Triage_agent-->>Triage: findings.md, Gather_rounds, refusal, underway
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>Triage_agent: Recommend (findings.md, item.md, recommendation.md, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, grillingAdvice, target
  Triage->>Triage_agent: LabelForAgent (category, itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: LabelForAgent_rounds, record, refusal
  Triage->>Triage_agent: DraftBrief (comment.md, item.md, agentBriefDoc, category, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds, refusal, underway
  Triage->>Triage_agent: DraftHumanBrief (comment.md, item.md, agentBriefDoc, category, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, refusal, underway
  Triage->>Triage_agent: DraftNotes (comment.md, item.md)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, underway
  Triage->>Triage_agent: DraftImplemented (comment.md, item.md, repo)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, refusal, underway
  Triage->>Triage_agent: DraftRejection (comment.md, item.md)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds, underway
  Triage->>Triage_agent: RecordRejection (comment.md, item.md, itemNumber, outOfScopeDoc, repo)
  Triage_agent-->>Triage: comment.md, RecordRejection_rounds, outOfScopePath, refusal, underway
  Triage->>Triage_agent: DraftProgress (comment.md, item.md)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, underway
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: PostBrief (comment.md, category, itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: PostBrief_rounds, record, refusal
  Triage->>Triage_agent: PostHumanBrief (comment.md, category, itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: PostHumanBrief_rounds, record, refusal
  Triage->>Triage_agent: PostNotes (comment.md, category, itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: PostNotes_rounds, record, refusal
  Triage->>Triage_agent: Close (comment.md, category, itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: Close_rounds, record, refusal
  Triage->>Triage_agent: ApplyNeedsTriage (comment.md, category, itemKind, itemNumber, labelStrings, repo, trackerConfig)
  Triage_agent-->>Triage: ApplyNeedsTriage_rounds, record, refusal
  Triage->>Triage_agent: Verify (findings.md, item.md, verification.md, category, itemKind, itemNumber, repo, trackerConfig)
  Triage_agent-->>Triage: verification.md, Verify_rounds, claim, refusal, target
  Triage->>Triage_agent: DraftStopNotes (comment.md, findings.md, item.md, recommendation.md, grillQuestions)
  Triage_agent-->>Triage: comment.md, DraftStopNotes_rounds, underway
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: PostStopNotes (comment.md, itemKind, itemNumber, repo, trackerConfig)
  Triage_agent-->>Triage: PostStopNotes_rounds, refusal, stopNotesUrl
  Triage->>Triage_agent: Grill (findings.md, grilling.md, item.md, verification.md, grillAnswers, grillQuestions, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, grillQuestions, refusal
  Triage->>role_maintainer: Unusual: asks unusual
  role_maintainer-->>Triage: answers unusual
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: Interpret —checkFailed→ ReportFailure
  Note over Triage: again: Interpret —failed→ ReportFailure
  Note over Triage: again: ReadItem —systemRefused→ ReportFailure
  Note over Triage: again: ReadItem —checkFailed→ ReportFailure
  Note over Triage: again: ReadItem —failed→ ReportFailure
  Note over Triage: again: ResolveConflict —resolved→ Route
  Note over Triage: again: ResolveConflict —overrideAsked→ ConfirmOverride
  Note over Triage: again: Attention —systemRefused→ ReportFailure
  Note over Triage: again: Attention —checkFailed→ ReportFailure
  Note over Triage: again: Attention —failed→ ReportFailure
  Note over Triage: again: ListByState —systemRefused→ ReportFailure
  Note over Triage: again: ListByState —checkFailed→ ReportFailure
  Note over Triage: again: ListByState —failed→ ReportFailure
  Note over Triage: again: ConfirmOverride —stopped→ ReportStop
  Note over Triage: again: EnterTriage —enteredTriage→ Gather
  Note over Triage: again: EnterTriage —systemRefused→ ReportFailure
  Note over Triage: again: EnterTriage —checkFailed→ ReportFailure
  Note over Triage: again: EnterTriage —failed→ ReportFailure
  Note over Triage: again: Gather —systemRefused→ ReportFailure
  Note over Triage: again: Gather —checkFailed→ ReportFailure
  Note over Triage: again: Gather —failed→ ReportFailure
  Note over Triage: again: Pick —picked→ ReadItem
  Note over Triage: again: Pick —stopped→ ReportStop
  Note over Triage: again: AskBrief —briefWanted→ ByTarget
  Note over Triage: again: AskBrief —stopped→ ReportStop
  Note over Triage: again: Recommend —checkFailed→ ReportFailure
  Note over Triage: again: Recommend —failed→ ReportFailure
  Note over Triage: again: LabelForAgent —systemRefused→ ReportFailure
  Note over Triage: again: LabelForAgent —checkFailed→ ReportFailure
  Note over Triage: again: LabelForAgent —failed→ ReportFailure
  Note over Triage: again: DraftBrief —systemRefused→ ReportFailure
  Note over Triage: again: DraftBrief —checkFailed→ ReportFailure
  Note over Triage: again: DraftBrief —failed→ ReportFailure
  Note over Triage: again: DraftHumanBrief —systemRefused→ ReportFailure
  Note over Triage: again: DraftHumanBrief —checkFailed→ ReportFailure
  Note over Triage: again: DraftHumanBrief —failed→ ReportFailure
  Note over Triage: again: DraftNotes —checkFailed→ ReportFailure
  Note over Triage: again: DraftNotes —failed→ ReportFailure
  Note over Triage: again: DraftImplemented —systemRefused→ ReportFailure
  Note over Triage: again: DraftImplemented —checkFailed→ ReportFailure
  Note over Triage: again: DraftImplemented —failed→ ReportFailure
  Note over Triage: again: DraftRejection —explanationDrafted→ Close
  Note over Triage: again: DraftRejection —checkFailed→ ReportFailure
  Note over Triage: again: DraftRejection —failed→ ReportFailure
  Note over Triage: again: RecordRejection —rejectionRecorded→ Close
  Note over Triage: again: RecordRejection —systemRefused→ ReportFailure
  Note over Triage: again: RecordRejection —checkFailed→ ReportFailure
  Note over Triage: again: RecordRejection —failed→ ReportFailure
  Note over Triage: again: DraftProgress —nothingToNote→ ApplyNeedsTriage
  Note over Triage: again: DraftProgress —checkFailed→ ReportFailure
  Note over Triage: again: DraftProgress —failed→ ReportFailure
  Note over Triage: again: Direct —overrideAsked→ ConfirmOverride
  Note over Triage: again: Direct —stopped→ ReportStop
  Note over Triage: again: PostBrief —systemRefused→ ReportFailure
  Note over Triage: again: PostBrief —checkFailed→ ReportFailure
  Note over Triage: again: PostBrief —failed→ ReportFailure
  Note over Triage: again: PostHumanBrief —systemRefused→ ReportFailure
  Note over Triage: again: PostHumanBrief —checkFailed→ ReportFailure
  Note over Triage: again: PostHumanBrief —failed→ ReportFailure
  Note over Triage: again: PostNotes —systemRefused→ ReportFailure
  Note over Triage: again: PostNotes —checkFailed→ ReportFailure
  Note over Triage: again: PostNotes —failed→ ReportFailure
  Note over Triage: again: Close —systemRefused→ ReportFailure
  Note over Triage: again: Close —checkFailed→ ReportFailure
  Note over Triage: again: Close —failed→ ReportFailure
  Note over Triage: again: ApplyNeedsTriage —systemRefused→ ReportFailure
  Note over Triage: again: ApplyNeedsTriage —checkFailed→ ReportFailure
  Note over Triage: again: ApplyNeedsTriage —failed→ ReportFailure
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: Verify —systemRefused→ ReportFailure
  Note over Triage: again: Verify —checkFailed→ ReportFailure
  Note over Triage: again: Verify —failed→ ReportFailure
  Note over Triage: again: DraftStopNotes —checkFailed→ ReportFailure
  Note over Triage: again: DraftStopNotes —failed→ ReportFailure
  Note over Triage: again: Settle —saveAsked→ DraftStopNotes
  Note over Triage: again: Settle —stopped→ ReportStop
  Note over Triage: again: PostStopNotes —stopNotesPosted→ ReportStop
  Note over Triage: again: PostStopNotes —systemRefused→ ReportFailure
  Note over Triage: again: PostStopNotes —checkFailed→ ReportFailure
  Note over Triage: again: PostStopNotes —failed→ ReportFailure
  Note over Triage: again: Transition —usual→ ByTarget
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: Grill —systemRefused→ ReportFailure
  Note over Triage: again: Grill —checkFailed→ ReportFailure
  Note over Triage: again: Grill —failed→ ReportFailure
  Note over Triage: again: Unusual —transitionConfirmed→ ByTarget
  Note over Triage: again: Unusual —chooseAgain→ Direct
  Note over Triage: again: Unusual —saveAsked→ DraftStopNotes
  Note over Triage: again: Unusual —stopped→ ReportStop
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Note over Triage: again: AnswerRound —grillingEnded→ Settle
  Note over Triage: again: AnswerRound —overrideAsked→ ConfirmOverride
  Note over Triage: again: AnswerRound —saveAsked→ DraftStopNotes
  Note over Triage: again: AnswerRound —stopped→ ReportStop
```

