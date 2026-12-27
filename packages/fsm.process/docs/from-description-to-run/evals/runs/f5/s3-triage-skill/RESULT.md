# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3810 lines) into 183 files (33078 lines). 134 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 177 pairs, 83 covering routes; 32 ms)
cases: ok (37 table leaves, 51523 cases, 87 from cases.json; 3085 ms)
  paths-needed: 32 crossings, 32 covered, 0 no path checks; keep 3 of 135 paths: answer-round-cancelled, grill-system-down, real-entry-unlabeled-route-for-agent
  branches: 16 decision branches, 16 taken by a path
PASS       agent-brief-check-failed (blocked)
PASS       agent-brief-failed (blocked)
PASS       agent-brief-system-down (blocked)
PASS       answer-round-cancelled (cancelled)
PASS       answer-round-round-answered-asked-again (readyForAgent)
PASS       answer-round-round-answered (readyForAgent)
PASS       answered (answered)
PASS       ask-brief-cancelled (cancelled)
PASS       blocked (blocked)
PASS       cancelled (cancelled)
PASS       check-direction-contradicted-needs-info (needsInfo)
PASS       check-direction-contradicted-needs-triage (needsTriage)
PASS       check-direction-contradicted-ready-for-human (readyForHuman)
PASS       check-direction-contradicted-wontfix (wontfix)
PASS       clear-conflict-check-failed (blocked)
PASS       clear-conflict-conflict-cleared (wontfix)
PASS       clear-conflict-failed (blocked)
PASS       clear-conflict-revised (wontfix)
PASS       clear-conflict-system-down (blocked)
PASS       close-check-failed (blocked)
PASS       close-failed (blocked)
PASS       close-system-down (blocked)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-changed (readyForAgent)
PASS       direct-built-accepted-sets-2 (wontfix)
PASS       direct-built-accepted-sets (wontfix)
PASS       direct-cancelled (cancelled)
PASS       direct-directed-sets-2 (readyForAgent)
PASS       direct-directed-sets (readyForAgent)
PASS       entry-replied-route-bug-rejected (wontfix)
PASS       entry-replied-route-enhancement-rejected (wontfix)
PASS       entry-replied-route-for-agent (readyForAgent)
PASS       entry-replied-route-for-human (readyForHuman)
PASS       entry-replied-route-info-needed (needsInfo)
PASS       entry-replied-route-stays-in-triage (needsTriage)
PASS       entry-replied (wontfix)
PASS       entry-unlabeled-route-bug-rejected (wontfix)
PASS       entry-unlabeled-route-enhancement-rejected (wontfix)
PASS       entry-unlabeled-route-for-agent (readyForAgent)
PASS       entry-unlabeled-route-for-human (readyForHuman)
PASS       entry-unlabeled-route-info-needed (needsInfo)
PASS       entry-unlabeled-route-stays-in-triage (needsTriage)
PASS       explain-bug-check-failed (blocked)
PASS       explain-bug-failed (blocked)
PASS       explain-bug-revised (wontfix)
PASS       explain-built-check-failed (blocked)
PASS       explain-built-failed (blocked)
PASS       explain-built-system-down (blocked)
PASS       explore-built-found (wontfix)
PASS       explore-check-failed (blocked)
PASS       explore-failed (blocked)
PASS       explore-system-down (blocked)
PASS       grill-check-failed (blocked)
PASS       grill-failed (blocked)
PASS       grill-reporter-needed (needsInfo)
PASS       grill-revised (readyForAgent)
PASS       grill-shaped (readyForAgent)
PASS       grill-system-down (blocked)
PASS       human-brief-check-failed (blocked)
PASS       human-brief-failed (blocked)
PASS       human-brief-revised (readyForHuman)
PASS       human-brief-system-down (blocked)
PASS       info-notes-check-failed (blocked)
PASS       info-notes-failed (blocked)
PASS       info-notes-revised (needsInfo)
PASS       interpret-check-failed (blocked)
PASS       interpret-failed (blocked)
PASS       interpret-revised (nothingToDo)
PASS       judge-shape-check-failed (blocked)
PASS       judge-shape-failed (blocked)
PASS       keep-in-triage-check-failed (blocked)
PASS       keep-in-triage-failed (blocked)
PASS       keep-in-triage-needs-triage-sets (needsTriage)
PASS       keep-in-triage-system-down (blocked)
PASS       list-attention-check-failed (blocked)
PASS       list-attention-failed (blocked)
PASS       list-attention-system-down (blocked)
PASS       list-ready-check-failed (blocked)
PASS       list-ready-failed (blocked)
PASS       list-ready-nothing-to-do (nothingToDo)
PASS       list-ready-revised (answered)
PASS       list-ready-system-down (blocked)
PASS       mark-needs-triage-check-failed (blocked)
PASS       mark-needs-triage-failed (blocked)
PASS       mark-needs-triage-revised (wontfix)
PASS       mark-needs-triage-system-down (blocked)
PASS       move-to-agent-check-failed (blocked)
PASS       move-to-agent-failed (blocked)
PASS       move-to-agent-revised (readyForAgent)
PASS       move-to-agent-system-down (blocked)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       no-match (noMatch)
PASS       nothing-to-do (nothingToDo)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (wontfix)
PASS       post-agent-brief-check-failed (blocked)
PASS       post-agent-brief-failed (blocked)
PASS       post-agent-brief-system-down (blocked)
PASS       post-human-brief-check-failed (blocked)
PASS       post-human-brief-failed (blocked)
PASS       post-human-brief-system-down (blocked)
PASS       post-notes-check-failed (blocked)
PASS       post-notes-failed (blocked)
PASS       post-notes-system-down (blocked)
PASS       progress-note-check-failed (blocked)
PASS       progress-note-failed (blocked)
PASS       progress-note-nothing-to-note (needsTriage)
PASS       progress-note-revised (needsTriage)
PASS       read-item-check-failed (blocked)
PASS       read-item-failed (blocked)
PASS       read-item-no-match (noMatch)
PASS       read-item-revised (wontfix)
PASS       read-item-system-down (blocked)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-check-failed (blocked)
PASS       recommend-failed (blocked)
PASS       record-rejection-check-failed (blocked)
PASS       record-rejection-failed (blocked)
PASS       record-rejection-revised (wontfix)
PASS       record-rejection-system-down (blocked)
PASS       settle-cancelled (cancelled)
PASS       settle-settled (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       transition-unusual-wontfix (wontfix)
PASS       verify-check-failed (blocked)
PASS       verify-claim-failed (wontfix)
PASS       verify-detail-missing (needsInfo)
PASS       verify-failed (blocked)
PASS       verify-revised (readyForAgent)
PASS       verify-system-down (blocked)
PASS       wontfix (wontfix)
  unproved  Triage: 7 of 177 pair(s) no path's trace takes, each on a covering route: Intake/ResolveConflict:reask, Attention/Pick:reask, ConfirmMove:reask, Apply/AskBrief:reask, Assess/Direct:reask, ConfirmUnusual:reask, Shape/Settle:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Interpret: notTriage → the end noMatch: sent as noMatch
EVENT   Triage/ListAttention: nothingWaiting → the end nothingToDo: sent as nothingToDo
EVENT   Triage/ListReady: readyListed → the end answered: sent as answered
EVENT   Triage/ListReady: noneReady → the end nothingToDo: sent as nothingToDo
EVENT   Triage/ReadItem: itemNotFound → the end noMatch: sent as noMatch
EVENT   Triage/PostAgentBrief: agentBriefPosted → the end readyForAgent: sent as readyForAgent
EVENT   Triage/MoveToAgent: agentRoleApplied → the end readyForAgent: sent as readyForAgent
EVENT   Triage/PostHumanBrief: humanBriefPosted → the end readyForHuman: sent as readyForHuman
EVENT   Triage/PostNotes: notesPosted → the end needsInfo: sent as needsInfo
EVENT   Triage/Close: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/KeepInTriage: triageKept → the end needsTriage: sent as needsTriage
EVENT   Triage/ReportBlocked: blockedReported → the end blocked: sent as blocked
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
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `answered` | `answered` | the shortest route to the end `answered` |
| `nothing-to-do` | `nothingToDo` | the shortest route to the end `nothingToDo` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `no-match` | `noMatch` | the shortest route to the end `noMatch` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `blocked` | `blocked` | the shortest route to the end `blocked` |
| `pick-picked` | `wontfix` | `Pick` sends `picked` back to `ReadItem` once |
| `clear-conflict-conflict-cleared` | `wontfix` | `ClearConflict` sends `conflictCleared` back to `Entry` once |
| `clear-conflict-system-down` | `blocked` | `ClearConflict` sends `systemDown` back to `ReportBlocked` once |
| `clear-conflict-check-failed` | `blocked` | `ClearConflict` sends `checkFailed` back to `ReportBlocked` once |
| `clear-conflict-failed` | `blocked` | `ClearConflict` sends `failed` back to `ReportBlocked` once |
| `mark-needs-triage-system-down` | `blocked` | `MarkNeedsTriage` sends `systemDown` back to `ReportBlocked` once |
| `mark-needs-triage-check-failed` | `blocked` | `MarkNeedsTriage` sends `checkFailed` back to `ReportBlocked` once |
| `mark-needs-triage-failed` | `blocked` | `MarkNeedsTriage` sends `failed` back to `ReportBlocked` once |
| `explore-system-down` | `blocked` | `Explore` sends `systemDown` back to `ReportBlocked` once |
| `explore-check-failed` | `blocked` | `Explore` sends `checkFailed` back to `ReportBlocked` once |
| `explore-failed` | `blocked` | `Explore` sends `failed` back to `ReportBlocked` once |
| `recommend-check-failed` | `blocked` | `Recommend` sends `checkFailed` back to `ReportBlocked` once |
| `recommend-failed` | `blocked` | `Recommend` sends `failed` back to `ReportBlocked` once |
| `verify-system-down` | `blocked` | `Verify` sends `systemDown` back to `ReportBlocked` once |
| `verify-check-failed` | `blocked` | `Verify` sends `checkFailed` back to `ReportBlocked` once |
| `verify-failed` | `blocked` | `Verify` sends `failed` back to `ReportBlocked` once |
| `settle-settled` | `readyForAgent` | `Settle` sends `settled` back to `JudgeShape` once |
| `judge-shape-check-failed` | `blocked` | `JudgeShape` sends `checkFailed` back to `ReportBlocked` once |
| `judge-shape-failed` | `blocked` | `JudgeShape` sends `failed` back to `ReportBlocked` once |
| `grill-shaped` | `readyForAgent` | `Grill` sends `shaped` back to `Transition` once |
| `grill-reporter-needed` | `needsInfo` | `Grill` sends `reporterNeeded` back to `Transition` once |
| `grill-system-down` | `blocked` | `Grill` sends `systemDown` back to `ReportBlocked` once |
| `grill-check-failed` | `blocked` | `Grill` sends `checkFailed` back to `ReportBlocked` once |
| `grill-failed` | `blocked` | `Grill` sends `failed` back to `ReportBlocked` once |
| `answer-round-round-answered` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `confirm-unusual-changed` | `readyForAgent` | `ConfirmUnusual` sends `changed` back to `Route` once |
| `agent-brief-system-down` | `blocked` | `AgentBrief` sends `systemDown` back to `ReportBlocked` once |
| `agent-brief-check-failed` | `blocked` | `AgentBrief` sends `checkFailed` back to `ReportBlocked` once |
| `agent-brief-failed` | `blocked` | `AgentBrief` sends `failed` back to `ReportBlocked` once |
| `post-agent-brief-system-down` | `blocked` | `PostAgentBrief` sends `systemDown` back to `ReportBlocked` once |
| `post-agent-brief-check-failed` | `blocked` | `PostAgentBrief` sends `checkFailed` back to `ReportBlocked` once |
| `post-agent-brief-failed` | `blocked` | `PostAgentBrief` sends `failed` back to `ReportBlocked` once |
| `move-to-agent-system-down` | `blocked` | `MoveToAgent` sends `systemDown` back to `ReportBlocked` once |
| `move-to-agent-check-failed` | `blocked` | `MoveToAgent` sends `checkFailed` back to `ReportBlocked` once |
| `move-to-agent-failed` | `blocked` | `MoveToAgent` sends `failed` back to `ReportBlocked` once |
| `human-brief-system-down` | `blocked` | `HumanBrief` sends `systemDown` back to `ReportBlocked` once |
| `human-brief-check-failed` | `blocked` | `HumanBrief` sends `checkFailed` back to `ReportBlocked` once |
| `human-brief-failed` | `blocked` | `HumanBrief` sends `failed` back to `ReportBlocked` once |
| `post-human-brief-system-down` | `blocked` | `PostHumanBrief` sends `systemDown` back to `ReportBlocked` once |
| `post-human-brief-check-failed` | `blocked` | `PostHumanBrief` sends `checkFailed` back to `ReportBlocked` once |
| `post-human-brief-failed` | `blocked` | `PostHumanBrief` sends `failed` back to `ReportBlocked` once |
| `info-notes-check-failed` | `blocked` | `InfoNotes` sends `checkFailed` back to `ReportBlocked` once |
| `info-notes-failed` | `blocked` | `InfoNotes` sends `failed` back to `ReportBlocked` once |
| `post-notes-system-down` | `blocked` | `PostNotes` sends `systemDown` back to `ReportBlocked` once |
| `post-notes-check-failed` | `blocked` | `PostNotes` sends `checkFailed` back to `ReportBlocked` once |
| `post-notes-failed` | `blocked` | `PostNotes` sends `failed` back to `ReportBlocked` once |
| `explain-built-system-down` | `blocked` | `ExplainBuilt` sends `systemDown` back to `ReportBlocked` once |
| `explain-built-check-failed` | `blocked` | `ExplainBuilt` sends `checkFailed` back to `ReportBlocked` once |
| `explain-built-failed` | `blocked` | `ExplainBuilt` sends `failed` back to `ReportBlocked` once |
| `explain-bug-check-failed` | `blocked` | `ExplainBug` sends `checkFailed` back to `ReportBlocked` once |
| `explain-bug-failed` | `blocked` | `ExplainBug` sends `failed` back to `ReportBlocked` once |
| `record-rejection-system-down` | `blocked` | `RecordRejection` sends `systemDown` back to `ReportBlocked` once |
| `record-rejection-check-failed` | `blocked` | `RecordRejection` sends `checkFailed` back to `ReportBlocked` once |
| `record-rejection-failed` | `blocked` | `RecordRejection` sends `failed` back to `ReportBlocked` once |
| `close-system-down` | `blocked` | `Close` sends `systemDown` back to `ReportBlocked` once |
| `close-check-failed` | `blocked` | `Close` sends `checkFailed` back to `ReportBlocked` once |
| `close-failed` | `blocked` | `Close` sends `failed` back to `ReportBlocked` once |
| `progress-note-check-failed` | `blocked` | `ProgressNote` sends `checkFailed` back to `ReportBlocked` once |
| `progress-note-failed` | `blocked` | `ProgressNote` sends `failed` back to `ReportBlocked` once |
| `keep-in-triage-system-down` | `blocked` | `KeepInTriage` sends `systemDown` back to `ReportBlocked` once |
| `keep-in-triage-check-failed` | `blocked` | `KeepInTriage` sends `checkFailed` back to `ReportBlocked` once |
| `keep-in-triage-failed` | `blocked` | `KeepInTriage` sends `failed` back to `ReportBlocked` once |
| `interpret-revised` | `nothingToDo` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `list-ready-revised` | `answered` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `wontfix` | the check sends a malformed answer back once: `ReadItem`, `Explore`, `Recommend`, `ExplainBuilt`, `Close` |
| `clear-conflict-revised` | `wontfix` | the check sends a malformed answer back once: `ClearConflict` |
| `mark-needs-triage-revised` | `wontfix` | the check sends a malformed answer back once: `MarkNeedsTriage` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `JudgeShape`, `AgentBrief`, `PostAgentBrief` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `move-to-agent-revised` | `readyForAgent` | the check sends a malformed answer back once: `MoveToAgent` |
| `human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `HumanBrief`, `PostHumanBrief` |
| `info-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `InfoNotes`, `PostNotes` |
| `explain-bug-revised` | `wontfix` | the check sends a malformed answer back once: `ExplainBug` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection` |
| `progress-note-revised` | `needsTriage` | the check sends a malformed answer back once: `ProgressNote`, `KeepInTriage` |
| `interpret-check-failed` | `blocked` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `blocked` | `Interpret` sends `failed` |
| `list-attention-system-down` | `blocked` | `ListAttention` sends `systemDown` |
| `list-attention-check-failed` | `blocked` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `blocked` | `ListAttention` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-ready-nothing-to-do` | `nothingToDo` | `ListReady` sends `nothingToDo` |
| `list-ready-system-down` | `blocked` | `ListReady` sends `systemDown` |
| `list-ready-check-failed` | `blocked` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `blocked` | `ListReady` sends `failed` |
| `read-item-no-match` | `noMatch` | `ReadItem` sends `noMatch` |
| `read-item-system-down` | `blocked` | `ReadItem` sends `systemDown` |
| `read-item-check-failed` | `blocked` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `blocked` | `ReadItem` sends `failed` |
| `entry-replied` | `wontfix` | `Entry` sends `replied` |
| `explore-built-found` | `wontfix` | `Explore` sends `builtFound` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-claim-failed` | `wontfix` | `Verify` sends `claimFailed` |
| `verify-detail-missing` | `needsInfo` | `Verify` sends `detailMissing` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled`, declined |
| `progress-note-nothing-to-note` | `needsTriage` | `ProgressNote` sends `nothingToNote` |
| `direct-directed-sets` | `readyForAgent` | `Direct` sets `direction` where `has(answer.direction)` |
| `direct-directed-sets-2` | `readyForAgent` | `Direct` sets `direction` where not `has(answer.direction)` |
| `direct-built-accepted-sets` | `wontfix` | `Direct` sets `direction` where `has(answer.direction)` |
| `direct-built-accepted-sets-2` | `wontfix` | `Direct` sets `direction` where not `has(answer.direction)` |
| `keep-in-triage-needs-triage-sets` | `needsTriage` | `KeepInTriage` sets `commentUrl` where `has(outputs.postedUrl)` |
| `entry-unlabeled-route-for-agent` | `readyForAgent` | `Entry` sends `unlabeled`, then `Route` sends `forAgent` |
| `entry-unlabeled-route-for-human` | `readyForHuman` | `Entry` sends `unlabeled`, then `Route` sends `forHuman` |
| `entry-unlabeled-route-info-needed` | `needsInfo` | `Entry` sends `unlabeled`, then `Route` sends `infoNeeded` |
| `entry-unlabeled-route-bug-rejected` | `wontfix` | `Entry` sends `unlabeled`, then `Route` sends `bugRejected` |
| `entry-unlabeled-route-enhancement-rejected` | `wontfix` | `Entry` sends `unlabeled`, then `Route` sends `enhancementRejected` |
| `entry-unlabeled-route-stays-in-triage` | `needsTriage` | `Entry` sends `unlabeled`, then `Route` sends `staysInTriage` |
| `entry-replied-route-for-agent` | `readyForAgent` | `Entry` sends `replied`, then `Route` sends `forAgent` |
| `entry-replied-route-for-human` | `readyForHuman` | `Entry` sends `replied`, then `Route` sends `forHuman` |
| `entry-replied-route-info-needed` | `needsInfo` | `Entry` sends `replied`, then `Route` sends `infoNeeded` |
| `entry-replied-route-bug-rejected` | `wontfix` | `Entry` sends `replied`, then `Route` sends `bugRejected` |
| `entry-replied-route-enhancement-rejected` | `wontfix` | `Entry` sends `replied`, then `Route` sends `enhancementRejected` |
| `entry-replied-route-stays-in-triage` | `needsTriage` | `Entry` sends `replied`, then `Route` sends `staysInTriage` |
| `check-direction-contradicted-ready-for-human` | `readyForHuman` | `CheckDirection` sends `contradicted`, then the end `readyForHuman` |
| `check-direction-contradicted-needs-info` | `needsInfo` | `CheckDirection` sends `contradicted`, then the end `needsInfo` |
| `check-direction-contradicted-wontfix` | `wontfix` | `CheckDirection` sends `contradicted`, then the end `wontfix` |
| `check-direction-contradicted-needs-triage` | `needsTriage` | `CheckDirection` sends `contradicted`, then the end `needsTriage` |
| `transition-unusual-wontfix` | `wontfix` | `Transition` sends `unusual`, then the end `wontfix` |
| `answer-round-round-answered-asked-again` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerRound` (speculative) |

Notes:
- no writer of targetOutcome before it is read
- no writer of contradiction before it is read
- no writer of verdict before it is read
- path confirm-unusual-proceeded dropped: not realizable by the generated data (Route sends alreadyBuilt, not forAgent)
- path transition-usual-arm-1 dropped: not realizable by the generated data (Direct sends directed, not builtAccepted)
- path transition-usual-arm-2 dropped: not realizable by the generated data (ReadItem sends revise, not itemRead)
- path entry-placed-ready-for-human dropped: not realizable by the generated data (Route sends alreadyBuilt, not forHuman)
- path entry-placed-needs-triage dropped: not realizable by the generated data (Route sends alreadyBuilt, not staysInTriage)
- path transition-unusual-needs-info dropped: not realizable by the generated data (Route sends alreadyBuilt, not infoNeeded)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `settleAfterVerify` | Once the claim is verified, who decides whether the request needs grilling and which outcome is applied? | The agent decides whether grilling is needed and applies the direction the maintainer gave after the recommendation. It asks again only when verification contradicts that direction (the claim fails, detail is insufficient, or the findings point to a different category or state). The text has one wait, at step 2 ('Wait for direction'), then runs verify, grill 'if needed' and apply, so a second stop on a confirmed claim adds nothing. | assume | Verify's outcomes set contradiction; CheckDirection sends only a contradicted direction to Settle; JudgeShape decides on grilling. |
| `whoIsGrilled` | Who answers the grilling questions? | The maintainer, in the session. This is practice rather than an explicit statement in the text: grilling is a live interview with whoever invoked the triage. Anything only the reporter can answer goes into the needs-info triage notes ('What we still need from you (@reporter)'). | fact | AnswerRound's role is the maintainer; Grill's reporterNeeded sends the reporter's questions to InfoNotes through needs-info. |
| `builtSkipsVerify` | Does an item the maintainer agrees is already implemented go straight to closing, without verifying the claim? | Yes, straight to closing. The text says 'If found, it's an already-implemented `wontfix` (step 5)'. As practice, the redundancy check has already shown where the behaviour lives, so there is nothing further to reproduce or grill. The close comment points to that place, and nothing is written to `.out-of-scope/`. | fact | Direct's builtAccepted skips the Shape phase; ExplainBuilt points to implementedAt, and Close closes. |
| `moveComment` | Does a direct move to a state other than ready-for-agent post the comment that state calls for in step 5? | Yes, post the comment that state calls for in step 5. The text says 'Confirm what you're about to do (role changes, comment, close), then act'. Grilling is skipped. For ready-for-agent, first ask whether to write a brief. For needs-triage the comment stays optional. Every comment starts with the AI disclaimer. | fact | ConfirmMove goes to Route and the comment of each state; AskBrief for ready-for-agent; ProgressNote's comment is optional; every draft's check holds the disclaimer. |
| `systemDown` | What happens when the tracker or the repository fails during a triage? | The run stops as blocked, reports what failed and which changes (comment, labels, close) were already applied, and the maintainer starts it again. The text does not cover failures. This is the smallest safe behaviour, since a restart reads the prior notes ('Resuming a previous session'), which helps avoid duplicate posts. | assume | The systemDown outcome of each step reaching a system, ReportBlocked writing blocked.md, and the end blocked. |

## Outside systems and their fakes

- tracker: The project issue tracker, holding issues, pull requests, labels and comments. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: code, tests, GLOSSARY.md, ADRs, the .out-of-scope/ knowledge base, the issue-tracker config and the label mapping. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- reference-docs: The skill's reference documents AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `referenceDocs`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The label mapping and the issue-tracker config are read from docs/agents/ in the repository: The source says they are provided without saying where. (source: "The mapping should have been provided to you")
- An item with a category role but no state role counts as unlabeled: It has no place in the state machine yet, as an item without labels. (source: "an unlabeled issue normally goes to `needs-triage` first")
- The .out-of-scope/, GLOSSARY.md and ADR changes stay in the working tree: The source asks to write them and says nothing of committing. (source: "write to `.out-of-scope/`")
- A maintainer who turns a question down stops the run; role changes already made stay: The source names no end for it. (source: "Wait for direction")
- For an enhancement issue, verification checks what it says of the present behaviour: The source details only bugs and PRs, but asks for the claim to be checked before any grilling. (source: "check that the claim holds up")
- The maintainer overrides at any time by choosing any state in the forms they are shown, or by a new move request: Those are the points where the run listens to the maintainer. (source: "The maintainer can override at any time")
- A state the maintainer names in answer to the flag on an unusual transition is applied without a second flag: The flag tells them an item normally moves on from needs-triage, and their answer is the confirmation the source asks for. (source: "flag transitions that look unusual and ask before proceeding")
- When grilling leaves questions only the reporter can answer, the item goes to needs-info: The owner puts those questions in the needs-info triage notes, which only that state posts. (source: "waiting on reporter for more information")

## Out of scope

- Waiting for the reporter's reply: The run ends in needs-info; a later run finds the reply in the attention list or when the item is named, returns it to needs-triage and resumes from the prior notes. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- The skill's own invocation settings: They configure the source's runtime, not the process. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `moveAsked`, `attentionAsked`, `readyAsked`, `mappingMissing`, `notTriage`, `systemDown` |
| `Triage/ListAttention` | triager | normal | medium | `bucketsListed`, `nothingWaiting`, `systemDown` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `noneReady`, `systemDown` |
| `Triage/ReadItem` | triager | normal | medium | `itemUnlabeled`, `itemRead`, `rolesConflict`, `itemNotFound`, `systemDown` |
| `Triage/ClearConflict` | triager | small | low | `conflictCleared`, `systemDown` |
| `Triage/MarkNeedsTriage` | triager | small | low | `triageOpened`, `systemDown` |
| `Triage/Explore` | triager | normal | high | `notBuilt`, `builtFound`, `systemDown` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | high | `claimConfirmed`, `directionDoubted`, `claimFailed`, `detailMissing`, `systemDown` |
| `Triage/JudgeShape` | triager | normal | medium | `inShape`, `grillingNeeded` |
| `Triage/Grill` | triager | normal | high | `roundAsked`, `shaped`, `reporterNeeded`, `systemDown` |
| `Triage/AgentBrief` | triager | normal | high | `agentBriefDrafted`, `systemDown` |
| `Triage/PostAgentBrief` | triager | small | low | `agentBriefPosted`, `systemDown` |
| `Triage/MoveToAgent` | triager | small | low | `agentRoleApplied`, `systemDown` |
| `Triage/HumanBrief` | triager | normal | medium | `humanBriefDrafted`, `systemDown` |
| `Triage/PostHumanBrief` | triager | small | low | `humanBriefPosted`, `systemDown` |
| `Triage/InfoNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/PostNotes` | triager | small | low | `notesPosted`, `systemDown` |
| `Triage/ExplainBuilt` | triager | normal | medium | `pointerDrafted`, `systemDown` |
| `Triage/ExplainBug` | triager | normal | medium | `explanationDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `rejectionRecorded`, `systemDown` |
| `Triage/Close` | triager | small | low | `itemClosed`, `systemDown` |
| `Triage/ProgressNote` | triager | normal | medium | `progressDrafted`, `nothingToNote` |
| `Triage/KeepInTriage` | triager | small | low | `triageKept`, `systemDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3810 lines of JSON; 1 process(es), 37 leaves (24 agent), 44 states with composites;
- library: 183 generated files, 33078 lines; 134 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (repo, request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, changesMade, item, mode, namedState, notice, problem
  Note over Triage: Intake
  Triage->>Triage_agent: ReadItem (item.md, item, repo, sentReadItem)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, changesMade, currentState, heldState, itemKind, notice, problem, reporterReplied, sentReadItem, stateRoles, title
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: MarkNeedsTriage (item, itemKind, repo)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, appliedState, changesMade, currentState, problem
  Triage->>Triage_agent: ClearConflict (currentState, item, itemKind, repo, stateRoles)
  Triage_agent-->>Triage: ClearConflict_rounds, appliedState, changesMade, problem
  Note over Triage: again: ReadItem —itemRead→ Entry
  Note over Triage: again: Entry —replied→ MarkNeedsTriage
  Note over Triage: again: ClearConflict —conflictCleared→ Entry
  Note over Triage: Attention
  Triage->>Triage_agent: ListAttention (attention.md, repo, request, sentListAttention)
  Triage_agent-->>Triage: attention.md, ListAttention_rounds, candidates, changesMade, notice, problem, sentListAttention
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ListReady (ready.md, repo, request, sentListReady)
  Triage_agent-->>Triage: ready.md, ListReady_rounds, changesMade, notice, problem, sentListReady
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Note over Triage: Assess
  Triage->>Triage_agent: Explore (findings.md, item.md, itemKind, repo, sentExplore)
  Triage_agent-->>Triage: findings.md, Explore_rounds, changesMade, foundAt, implementedAt, problem, sentExplore
  Triage->>Triage_agent: Recommend (findings.md, item.md, recommendation.md, currentState, implementedAt, itemKind, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedOutcome, sentRecommend
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Explore —builtFound→ Recommend
  Note over Triage: Apply
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>Triage_agent: AgentBrief (comment.md, findings.md, grilling.md, item.md, verification.md, category, direction, itemKind, referenceDocs, repo, sentAgentBrief)
  Triage_agent-->>Triage: comment.md, AgentBrief_rounds, changesMade, problem, sentAgentBrief
  Triage->>Triage_agent: HumanBrief (comment.md, findings.md, grilling.md, item.md, verification.md, category, direction, itemKind, referenceDocs, repo, sentHumanBrief)
  Triage_agent-->>Triage: comment.md, HumanBrief_rounds, changesMade, problem, sentHumanBrief
  Triage->>Triage_agent: InfoNotes (comment.md, findings.md, grilling.md, item.md, verification.md, direction, itemKind, sentInfoNotes)
  Triage_agent-->>Triage: comment.md, InfoNotes_rounds, sentInfoNotes
  Triage->>Triage_agent: ExplainBuilt (comment.md, findings.md, item.md, direction, implementedAt, repo, sentExplainBuilt)
  Triage_agent-->>Triage: comment.md, ExplainBuilt_rounds, changesMade, implementedAt, problem, sentExplainBuilt
  Triage->>Triage_agent: ExplainBug (comment.md, findings.md, grilling.md, item.md, verification.md, direction, sentExplainBug)
  Triage_agent-->>Triage: comment.md, ExplainBug_rounds, sentExplainBug
  Triage->>Triage_agent: RecordRejection (comment.md, findings.md, grilling.md, item.md, direction, item, referenceDocs, repo, sentRecordRejection)
  Triage_agent-->>Triage: comment.md, RecordRejection_rounds, changesMade, problem, rejectionPath, sentRecordRejection
  Triage->>Triage_agent: ProgressNote (comment.md, findings.md, grilling.md, item.md, verification.md, direction, sentProgressNote)
  Triage_agent-->>Triage: comment.md, ProgressNote_rounds, progressNoted, sentProgressNote
  Triage->>Triage_agent: MoveToAgent (category, item, itemKind, repo)
  Triage_agent-->>Triage: MoveToAgent_rounds, appliedCategory, appliedState, changesMade, commentUrl, problem
  Triage->>Triage_agent: PostAgentBrief (comment.md, category, item, itemKind, repo)
  Triage_agent-->>Triage: PostAgentBrief_rounds, appliedCategory, appliedState, changesMade, commentUrl, problem
  Triage->>Triage_agent: PostHumanBrief (comment.md, category, item, itemKind, repo)
  Triage_agent-->>Triage: PostHumanBrief_rounds, appliedCategory, appliedState, changesMade, commentUrl, problem
  Triage->>Triage_agent: PostNotes (comment.md, category, item, itemKind, repo)
  Triage_agent-->>Triage: PostNotes_rounds, appliedCategory, appliedState, changesMade, commentUrl, problem
  Triage->>Triage_agent: Close (comment.md, category, item, itemKind, repo)
  Triage_agent-->>Triage: Close_rounds, appliedCategory, appliedState, changesMade, closed, commentUrl, problem
  Triage->>Triage_agent: KeepInTriage (comment.md, category, item, itemKind, progressNoted, repo)
  Triage_agent-->>Triage: KeepInTriage_rounds, appliedCategory, appliedState, changesMade, commentUrl, postedUrl, problem
  Note over Triage: again: AskBrief —briefWanted→ AgentBrief
  Note over Triage: again: ExplainBug —explanationDrafted→ Close
  Note over Triage: again: RecordRejection —rejectionRecorded→ Close
  Note over Triage: again: ProgressNote —nothingToNote→ KeepInTriage
  Note over Triage: Shape
  Triage->>Triage_agent: Verify (findings.md, item.md, verification.md, category, direction, item, itemKind, repo, sentVerify, targetOutcome)
  Triage_agent-->>Triage: verification.md, Verify_rounds, changesMade, codePath, contradiction, doubt, problem, sentVerify, verdict
  Triage->>Triage_agent: JudgeShape (findings.md, item.md, verification.md, category, direction, targetOutcome)
  Triage_agent-->>Triage: JudgeShape_rounds, grillFocus
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Note over Triage: Grilling
  Triage->>Triage_agent: Grill (findings.md, grilling.md, item.md, verification.md, direction, grillFocus, questions, repo, roundAnswers, sentGrill)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, changesMade, problem, questions, sentGrill, targetOutcome
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Note over Triage: again: Verify —directionDoubted→ CheckDirection
  Note over Triage: again: Verify —claimFailed→ CheckDirection
  Note over Triage: again: Verify —detailMissing→ CheckDirection
  Note over Triage: again: Settle —settled→ JudgeShape
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: again: Interpret —moveAsked→ Intake
  Note over Triage: again: Interpret —checkFailed→ ReportBlocked
  Note over Triage: again: Interpret —failed→ ReportBlocked
  Note over Triage: again: Intake —systemDown→ ReportBlocked
  Note over Triage: again: Intake —checkFailed→ ReportBlocked
  Note over Triage: again: Intake —failed→ ReportBlocked
  Note over Triage: again: Intake —triageOpened→ Assess
  Note over Triage: again: Attention —systemDown→ ReportBlocked
  Note over Triage: again: Attention —checkFailed→ ReportBlocked
  Note over Triage: again: Attention —failed→ ReportBlocked
  Note over Triage: again: Attention —picked→ Intake
  Note over Triage: again: ListReady —systemDown→ ReportBlocked
  Note over Triage: again: ListReady —checkFailed→ ReportBlocked
  Note over Triage: again: ListReady —failed→ ReportBlocked
  Note over Triage: again: Assess —systemDown→ ReportBlocked
  Note over Triage: again: Assess —checkFailed→ ReportBlocked
  Note over Triage: again: Assess —failed→ ReportBlocked
  Note over Triage: again: Apply —systemDown→ ReportBlocked
  Note over Triage: again: Apply —checkFailed→ ReportBlocked
  Note over Triage: again: Apply —failed→ ReportBlocked
  Note over Triage: again: Shape —systemDown→ ReportBlocked
  Note over Triage: again: Shape —checkFailed→ ReportBlocked
  Note over Triage: again: Shape —failed→ ReportBlocked
  Note over Triage: again: Shape —inShape→ Transition
  Note over Triage: again: Shape —shaped→ Transition
  Note over Triage: again: Shape —reporterNeeded→ Transition
  Note over Triage: again: Transition —usual→ Apply
  Note over Triage: again: ConfirmUnusual —proceeded→ Apply
  Note over Triage: again: ConfirmUnusual —changed→ Apply
```

