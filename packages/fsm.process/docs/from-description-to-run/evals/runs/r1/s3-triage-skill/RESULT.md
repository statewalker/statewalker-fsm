# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4122 lines) into 149 files (34594 lines). 102 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 170 pairs, 62 covering routes; 24 ms)
cases: ok (54 table leaves, 26358 cases, 67 from cases.json; 1669 ms)
  paths-needed: 30 crossings, 30 covered, 0 no path checks; keep 2 of 103 paths: grill-answer-answered-asked-again, real-decide-outcome-chosen
  branches: 13 decision branches, 13 taken by a path
PASS       apply-for-agent-check-failed (stopped)
PASS       apply-for-agent-failed (stopped)
PASS       apply-for-human-check-failed (stopped)
PASS       apply-for-human-failed (stopped)
PASS       apply-for-human-stopped (stopped)
PASS       apply-needs-info-check-failed (stopped)
PASS       apply-needs-info-failed (stopped)
PASS       apply-needs-info-stopped (stopped)
PASS       apply-needs-triage-check-failed (stopped)
PASS       apply-needs-triage-failed (stopped)
PASS       apply-needs-triage-stopped (stopped)
PASS       cancelled (cancelled)
PASS       close-check-failed (stopped)
PASS       close-failed (stopped)
PASS       close-out-of-scope-check-failed (stopped)
PASS       close-out-of-scope-failed (stopped)
PASS       close-out-of-scope-stopped (stopped)
PASS       close-stopped (stopped)
PASS       closed (closed)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-move-move-confirmed-arm-1-stays-in-triage (triaged)
PASS       confirm-move-move-confirmed-arm-2-built (closed)
PASS       confirm-move-move-confirmed-sets-2 (triaged)
PASS       confirm-move-move-confirmed-sets (triaged)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-transition-approved (triaged)
PASS       confirm-unusual-transition-refused (triaged)
PASS       decide-cancelled (cancelled)
PASS       decide-grill-asked-sets-2 (triaged)
PASS       decide-grill-asked-sets (triaged)
PASS       decide-outcome-chosen (triaged)
PASS       direct-cancelled (cancelled)
PASS       direct-outcome-chosen-sets-2 (triaged)
PASS       direct-outcome-chosen-sets (triaged)
PASS       direct-revision-asked-asked-again (triaged)
PASS       direct-revision-asked (triaged)
PASS       direct-verify-asked-sets-2 (triaged)
PASS       draft-agent-brief-check-failed (stopped)
PASS       draft-agent-brief-failed (stopped)
PASS       draft-bug-rejection-check-failed (stopped)
PASS       draft-bug-rejection-failed (stopped)
PASS       draft-bug-rejection-revised (closed)
PASS       draft-human-brief-check-failed (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-human-brief-revised (triaged)
PASS       draft-implemented-check-failed (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-implemented-revised (closed)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-notes-revised (triaged)
PASS       draft-out-of-scope-check-failed (stopped)
PASS       draft-out-of-scope-failed (stopped)
PASS       draft-out-of-scope-revised (closed)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-progress-nothing-to-add (triaged)
PASS       draft-progress-revised (triaged)
PASS       explore-already-implemented (triaged)
PASS       explore-check-failed (stopped)
PASS       explore-failed (stopped)
PASS       grill-answer-answered-asked-again (triaged)
PASS       grill-answer-answered (triaged)
PASS       grill-answer-cancelled (cancelled)
PASS       grill-answer-grilling-ended (triaged)
PASS       grill-ask-check-failed (stopped)
PASS       grill-ask-failed (stopped)
PASS       grill-ask-revised (triaged)
PASS       grill-ask-shaped (triaged)
PASS       interpret-check-failed (stopped)
PASS       interpret-failed (stopped)
PASS       item-not-found (itemNotFound)
PASS       list-attention-check-failed (stopped)
PASS       list-attention-failed (stopped)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-nothing-waiting (nothingWaiting)
PASS       list-ready-revised (listed)
PASS       listed (listed)
PASS       mapping-missing (mappingMissing)
PASS       nothing-waiting (nothingWaiting)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (triaged)
PASS       read-config-check-failed (stopped)
PASS       read-config-failed (stopped)
PASS       read-config-revised (nothingWaiting)
PASS       read-item-check-failed (stopped)
PASS       read-item-failed (stopped)
PASS       read-item-pr-read (triaged)
PASS       read-item-revised (triaged)
PASS       recommend-check-failed (stopped)
PASS       recommend-failed (stopped)
PASS       request-unclear (requestUnclear)
PASS       settle-roles-roles-settled (triaged)
PASS       stopped (stopped)
PASS       transition-reply-missing (triaged)
PASS       transition-usual-closed (closed)
PASS       triaged (triaged)
PASS       verify-check-failed (stopped)
PASS       verify-claim-failed (triaged)
PASS       verify-detail-insufficient (triaged)
PASS       verify-failed (stopped)
  unproved  Triage: 5 of 170 pair(s) no path's trace takes, each on a covering route: Item/SettleRoles:reask, Request/Pick:reask, ConfirmMove:reask, Shape/Decide:reask, ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/Outcome: dissolved into its parent: it shares 6 cell(s) inside while 14 cross it (a composite groups states that share cells)
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
EVENT   Triage/ApplyForAgent: agentReady → the end triaged: sent as triaged
EVENT   Triage/ApplyForAgent: notApplied → the end stopped: sent as stopped
EVENT   Triage/ApplyForHuman: humanReady → the end triaged: sent as triaged
EVENT   Triage/ApplyForHuman: notApplied → the end stopped: sent as stopped
EVENT   Triage/ApplyNeedsInfo: infoNeeded → the end triaged: sent as triaged
EVENT   Triage/ApplyNeedsInfo: notApplied → the end stopped: sent as stopped
EVENT   Triage/ApplyNeedsTriage: leftInTriage → the end triaged: sent as triaged
EVENT   Triage/ApplyNeedsTriage: notApplied → the end stopped: sent as stopped
EVENT   Triage/Close: itemClosed → the end closed: sent as closed
EVENT   Triage/Close: notApplied → the end stopped: sent as stopped
EVENT   Triage/CloseOutOfScope: enhancementClosed → the end closed: sent as closed
EVENT   Triage/CloseOutOfScope: notApplied → the end stopped: sent as stopped
EVENT   Triage/ReadConfigStopped: readConfigStopped → the end stopped: sent as stopped
EVENT   Triage/InterpretStopped: interpretStopped → the end stopped: sent as stopped
EVENT   Triage/ListAttentionStopped: listAttentionStopped → the end stopped: sent as stopped
EVENT   Triage/ListReadyStopped: listReadyStopped → the end stopped: sent as stopped
EVENT   Triage/ReadItemStopped: readItemStopped → the end stopped: sent as stopped
EVENT   Triage/ExploreStopped: exploreStopped → the end stopped: sent as stopped
EVENT   Triage/RecommendStopped: recommendStopped → the end stopped: sent as stopped
EVENT   Triage/VerifyStopped: verifyStopped → the end stopped: sent as stopped
EVENT   Triage/GrillAskStopped: grillAskStopped → the end stopped: sent as stopped
EVENT   Triage/DraftAgentBriefStopped: draftAgentBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftHumanBriefStopped: draftHumanBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftNotesStopped: draftNotesStopped → the end stopped: sent as stopped
EVENT   Triage/DraftImplementedStopped: draftImplementedStopped → the end stopped: sent as stopped
EVENT   Triage/DraftBugRejectionStopped: draftBugRejectionStopped → the end stopped: sent as stopped
EVENT   Triage/DraftOutOfScopeStopped: draftOutOfScopeStopped → the end stopped: sent as stopped
EVENT   Triage/DraftProgressStopped: draftProgressStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyForAgentStopped: applyForAgentStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyForHumanStopped: applyForHumanStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyNeedsInfoStopped: applyNeedsInfoStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyNeedsTriageStopped: applyNeedsTriageStopped → the end stopped: sent as stopped
EVENT   Triage/CloseStopped: closeStopped → the end stopped: sent as stopped
EVENT   Triage/CloseOutOfScopeStopped: closeOutOfScopeStopped → the end stopped: sent as stopped
```

## Findings

None is open. The compiler dropped 13 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `triaged` | `triaged` | the shortest route to the end `triaged` |
| `closed` | `closed` | the shortest route to the end `closed` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `mapping-missing` | `mappingMissing` | the shortest route to the end `mappingMissing` |
| `request-unclear` | `requestUnclear` | the shortest route to the end `requestUnclear` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `pick-picked` | `triaged` | `Pick` sends `picked` back to `ReadItem` once |
| `settle-roles-roles-settled` | `triaged` | `SettleRoles` sends `rolesSettled` back to `Mode` once |
| `direct-revision-asked` | `triaged` | `Direct` sends `revisionAsked` back to `Recommend` twice, the second round with the same answers |
| `decide-outcome-chosen` | `triaged` | `Decide` sends `outcomeChosen` back to `Transition` once |
| `grill-ask-shaped` | `triaged` | `GrillAsk` sends `shaped` back to `Decide` twice, the second round with the same answers |
| `grill-answer-answered` | `triaged` | `GrillAnswer` sends `answered` back to `GrillAsk` twice, the second round with the same answers |
| `grill-answer-grilling-ended` | `triaged` | `GrillAnswer` sends `grillingEnded` back to `Decide` twice, the second round with the same answers |
| `confirm-unusual-transition-approved` | `triaged` | `ConfirmUnusual` sends `transitionApproved` back to `Route` once |
| `confirm-unusual-transition-refused` | `triaged` | `ConfirmUnusual` sends `transitionRefused` back to `Recommend` twice, the second round with the same answers |
| `read-config-revised` | `nothingWaiting` | the check sends a malformed answer back once: `ReadConfig`, `Interpret`, `ListAttention` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `read-item-revised` | `triaged` | the check sends a malformed answer back once: `ReadItem`, `Explore`, `Recommend`, `DraftAgentBrief`, `ApplyForAgent` |
| `grill-ask-revised` | `triaged` | the check sends a malformed answer back once: `GrillAsk` |
| `draft-human-brief-revised` | `triaged` | the check sends a malformed answer back once: `DraftHumanBrief`, `ApplyForHuman` |
| `draft-notes-revised` | `triaged` | the check sends a malformed answer back once: `DraftNotes`, `ApplyNeedsInfo` |
| `draft-implemented-revised` | `closed` | the check sends a malformed answer back once: `DraftImplemented`, `Close` |
| `draft-bug-rejection-revised` | `closed` | the check sends a malformed answer back once: `DraftBugRejection` |
| `draft-out-of-scope-revised` | `closed` | the check sends a malformed answer back once: `DraftOutOfScope`, `CloseOutOfScope` |
| `draft-progress-revised` | `triaged` | the check sends a malformed answer back once: `DraftProgress`, `ApplyNeedsTriage` |
| `read-config-check-failed` | `stopped` | `ReadConfig` sends `checkFailed` |
| `read-config-failed` | `stopped` | `ReadConfig` sends `failed` |
| `interpret-check-failed` | `stopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `list-attention-check-failed` | `stopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `stopped` | `ListAttention` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-ready-nothing-waiting` | `nothingWaiting` | `ListReady` sends `nothingWaiting` |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `read-item-pr-read` | `triaged` | `ReadItem` sends `prRead` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `explore-already-implemented` | `triaged` | `Explore` sends `alreadyImplemented` |
| `explore-check-failed` | `stopped` | `Explore` sends `checkFailed` |
| `explore-failed` | `stopped` | `Explore` sends `failed` |
| `recommend-check-failed` | `stopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-claim-failed` | `triaged` | `Verify` sends `claimFailed` |
| `verify-detail-insufficient` | `triaged` | `Verify` sends `detailInsufficient` |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `decide-cancelled` | `cancelled` | `Decide` sends `cancelled`, declined |
| `grill-ask-check-failed` | `stopped` | `GrillAsk` sends `checkFailed` |
| `grill-ask-failed` | `stopped` | `GrillAsk` sends `failed` |
| `grill-answer-cancelled` | `cancelled` | `GrillAnswer` sends `cancelled`, declined |
| `transition-reply-missing` | `triaged` | `Transition` sends `replyMissing` |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `draft-agent-brief-check-failed` | `stopped` | `DraftAgentBrief` sends `checkFailed` |
| `draft-agent-brief-failed` | `stopped` | `DraftAgentBrief` sends `failed` |
| `draft-human-brief-check-failed` | `stopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-implemented-check-failed` | `stopped` | `DraftImplemented` sends `checkFailed` |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` |
| `draft-bug-rejection-check-failed` | `stopped` | `DraftBugRejection` sends `checkFailed` |
| `draft-bug-rejection-failed` | `stopped` | `DraftBugRejection` sends `failed` |
| `draft-out-of-scope-check-failed` | `stopped` | `DraftOutOfScope` sends `checkFailed` |
| `draft-out-of-scope-failed` | `stopped` | `DraftOutOfScope` sends `failed` |
| `draft-progress-nothing-to-add` | `triaged` | `DraftProgress` sends `nothingToAdd` |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `apply-for-agent-check-failed` | `stopped` | `ApplyForAgent` sends `checkFailed` |
| `apply-for-agent-failed` | `stopped` | `ApplyForAgent` sends `failed` |
| `apply-for-human-stopped` | `stopped` | `ApplyForHuman` sends `stopped` |
| `apply-for-human-check-failed` | `stopped` | `ApplyForHuman` sends `checkFailed` |
| `apply-for-human-failed` | `stopped` | `ApplyForHuman` sends `failed` |
| `apply-needs-info-stopped` | `stopped` | `ApplyNeedsInfo` sends `stopped` |
| `apply-needs-info-check-failed` | `stopped` | `ApplyNeedsInfo` sends `checkFailed` |
| `apply-needs-info-failed` | `stopped` | `ApplyNeedsInfo` sends `failed` |
| `apply-needs-triage-stopped` | `stopped` | `ApplyNeedsTriage` sends `stopped` |
| `apply-needs-triage-check-failed` | `stopped` | `ApplyNeedsTriage` sends `checkFailed` |
| `apply-needs-triage-failed` | `stopped` | `ApplyNeedsTriage` sends `failed` |
| `close-stopped` | `stopped` | `Close` sends `stopped` |
| `close-check-failed` | `stopped` | `Close` sends `checkFailed` |
| `close-failed` | `stopped` | `Close` sends `failed` |
| `close-out-of-scope-stopped` | `stopped` | `CloseOutOfScope` sends `stopped` |
| `close-out-of-scope-check-failed` | `stopped` | `CloseOutOfScope` sends `checkFailed` |
| `close-out-of-scope-failed` | `stopped` | `CloseOutOfScope` sends `failed` |
| `confirm-move-move-confirmed-sets` | `triaged` | `ConfirmMove` sets `note` where `has(answer.note)` |
| `confirm-move-move-confirmed-sets-2` | `triaged` | `ConfirmMove` sets `note` where not `has(answer.note)` |
| `direct-verify-asked-sets-2` | `triaged` | `Direct` sets `note` where not `has(answer.note)` |
| `direct-outcome-chosen-sets` | `triaged` | `Direct` sets `note` where `has(answer.note)` |
| `direct-outcome-chosen-sets-2` | `triaged` | `Direct` sets `note` where not `has(answer.note)` |
| `decide-grill-asked-sets` | `triaged` | `Decide` sets `note` where `has(answer.note)` |
| `decide-grill-asked-sets-2` | `triaged` | `Decide` sets `note` where not `has(answer.note)` |
| `transition-usual-closed` | `closed` | `Transition` sends `usual`, then the end `closed` |
| `confirm-move-move-confirmed-arm-1-stays-in-triage` | `triaged` | `ConfirmMove` sends `moveConfirmed` by the arm 1 of its condition: `answer.state != "wontfix"`; there `Route` sends `staysInTriage` |
| `confirm-move-move-confirmed-arm-2-built` | `closed` | `ConfirmMove` sends `moveConfirmed` by the arm 2 of its condition: `answer.wontfixReason != "none"`; there `Route` sends `built` |
| `direct-revision-asked-asked-again` | `triaged` | `Direct` sends `revisionAsked` back to `Recommend` twice, the second round with the same answers; asked again first (a needed answer left blank): `Direct` (speculative) |
| `grill-answer-answered-asked-again` | `triaged` | `GrillAnswer` sends `answered` back to `GrillAsk` twice, the second round with the same answers; asked again first (a needed answer left blank): `GrillAnswer` (speculative) |

Notes:
- the form that gives currentState takes no "none"
- no writer of state before it is read
- path verify-revised dropped: not realizable by the generated data (Verify sends revise, not claimConfirmed)
- path transition-settled-state-left-route-for-human dropped: not realizable by the generated data (Route sends forAgent, not forHuman)
- path transition-settled-state-left-route-for-reporter dropped: not realizable by the generated data (Route sends forAgent, not forReporter)
- path transition-settled-state-left-route-built dropped: not realizable by the generated data (Route sends forAgent, not built)
- path transition-settled-state-left-route-bug-rejected dropped: not realizable by the generated data (Route sends forAgent, not bugRejected)
- path transition-settled-state-left-route-enhancement-rejected dropped: not realizable by the generated data (Route sends forAgent, not enhancementRejected)
- path transition-settled-state-left-route-stays-in-triage dropped: not realizable by the generated data (Route sends forAgent, not staysInTriage)
- path transition-reply-missing-route-for-human dropped: not realizable by the generated data (Route sends forAgent, not forHuman)
- path transition-reply-missing-route-for-reporter dropped: not realizable by the generated data (Route sends forAgent, not forReporter)
- path transition-reply-missing-route-built dropped: not realizable by the generated data (Route sends forAgent, not built)
- path transition-reply-missing-route-bug-rejected dropped: not realizable by the generated data (Route sends forAgent, not bugRejected)
- path transition-reply-missing-route-enhancement-rejected dropped: not realizable by the generated data (Route sends forAgent, not enhancementRejected)
- path transition-reply-missing-route-stays-in-triage dropped: not realizable by the generated data (Route sends forAgent, not staysInTriage)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-decides-grilling` | Who decides whether a request needs grilling? | The maintainer, after seeing the verification. The agent may say whether it thinks the request needs fleshing out and why, but the maintainer decides. This is a choice: the text says only "Grill (if needed). If the request needs fleshing out", and I pick the maintainer because the process has them direct the work ("Wait for direction") and grilling is a conversation that takes their time. | fact | Decide: the maintainer's answer grillAsked or outcomeChosen; Verify writes the triager's view under `## Needs fleshing out` in verification.md, which Decide shows. |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes. The maintainer may drop the run while it waits for them to pick an item. This is practice, not text ("The maintainer can override at any time" speaks of state changes). At that point only a read-only listing has been made, so there is no work to undo or save and no label, comment or close is applied. The run just ends. | fact | Pick: declining the form sends cancelled, to the end cancelled, as every other form of the maintainer does. |
| `unusual-transitions` | Which transitions count as unusual in a full triage? | Leaving ready-for-agent, ready-for-human or wontfix, and leaving needs-info without a reporter reply, are unusual. An unlabeled item evaluated in this run counts as needs-triage, so moving it straight to an outcome is not asked about. I pick this because the text says an unlabeled issue only "normally" goes to needs-triage first, and asking on every ordinary first triage would add a confirmation with no value. | fact | Transition: branches settledStateLeft and replyMissing go to ConfirmUnusual, usual goes to Outcome. |
| `move-comments` | On a quick move to a state other than ready-for-agent, is the comment that state asks for posted? | Yes. After confirming with the maintainer, write and post the comment that state calls for, with the disclaimer: triage notes for needs-info, the human brief for ready-for-human, or the reason-dependent comment for wontfix (plus the .out-of-scope entry for a rejected enhancement). For needs-triage the comment stays optional. I pick this because the text says to "Confirm what you're about to do (role changes, comment, close), then act", and step 5 defines those comments; only grilling is skipped. | fact | ConfirmMove: moveConfirmed goes to Outcome, where Route picks the draft step of the state; only ready-for-agent without a brief posts none, and DraftProgress may add nothing. |
| `verify-skippable` | May the maintainer apply an outcome straight after the recommendation, without verification? | Yes. The maintainer may direct an outcome straight after the recommendation without verification, for example for an already implemented request. I pick this because the text says "Wait for direction" and "The maintainer can override at any time". Without that direction, verification runs before any grilling. | fact | Direct: outcomeChosen goes to Transition without Verify; verifyAsked goes to Shape, whose first step is Verify, before any GrillAsk. |

## Outside systems and their fakes

- issue tracker: The project's issue tracker, holding its issues and pull requests, their labels and comments. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, glossary, ADRs, tracker config, label mapping and .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- reference docs: The skill's two reference documents, AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `referenceDocs`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The maintainer overrides at each point the run asks them: the recommendation, the verification, each grilling round and an unusual transition: Those are where the run waits for them; between runs a move request overrides. (source: "The maintainer can override at any time")
- A claim that fails its verification goes to the maintainer, who picks the outcome: The source gives a signal only for insufficient detail. (source: "Report what happened")
- The forms of AGENT-BRIEF.md and OUT-OF-SCOPE.md in the fakes are stand-ins: The two documents were not given; the agent reads the real ones from referenceDocs. (source: "## Reference docs")
- Changes to GLOSSARY.md, the ADRs and .out-of-scope/ are left in the checkout uncommitted: The source asks to write them, not to commit them. (source: "updating `GLOSSARY.md`/ADRs inline as decisions land")

## Out of scope

- disable-model-invocation: true, and the skill's name and description: They configure the source's own runtime. (source: "disable-model-invocation: true")
- The reporter's reply, and the return of a needs-info item to needs-triage: The reply comes after the run ends; a later run shows the item among those needing attention, and triages it again with the updated picture. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- An agent or a human taking the ready item up: It follows the end of the triage. (source: "ready for an AFK agent")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/ReadConfig` | triager | small | low | `configured`, `mappingMissing` |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `moveAsked`, `attentionAsked`, `readyAsked`, `requestUnclear` |
| `Triage/ListAttention` | triager | normal | medium | `attentionListed`, `nothingWaiting` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `nothingWaiting` |
| `Triage/ReadItem` | triager | small | low | `issueRead`, `prRead`, `rolesConflict`, `itemNotFound` |
| `Triage/Explore` | triager | big | high | `notImplemented`, `alreadyImplemented` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | big | high | `claimConfirmed`, `claimFailed`, `detailInsufficient` |
| `Triage/GrillAsk` | triager | big | high | `questionsAsked`, `shaped` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `agentBriefDrafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftImplemented` | triager | normal | medium | `pointerDrafted` |
| `Triage/DraftBugRejection` | triager | normal | medium | `explanationDrafted` |
| `Triage/DraftOutOfScope` | triager | normal | medium | `rejectionRecorded` |
| `Triage/DraftProgress` | triager | normal | medium | `progressDrafted`, `nothingToAdd` |
| `Triage/ApplyForAgent` | triager | small | low | `agentReady`, `notApplied` |
| `Triage/ApplyForHuman` | triager | small | low | `humanReady`, `notApplied` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `infoNeeded`, `notApplied` |
| `Triage/ApplyNeedsTriage` | triager | small | low | `leftInTriage`, `notApplied` |
| `Triage/Close` | triager | small | low | `itemClosed`, `notApplied` |
| `Triage/CloseOutOfScope` | triager | small | low | `enhancementClosed`, `notApplied` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4122 lines of JSON; 1 process(es), 54 leaves (22 agent), 59 states with composites;
- library: 149 generated files, 34594 lines; 102 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Note over Triage: Request
  Triage->>Triage_agent: ReadConfig (repo)
  Triage_agent-->>Triage: ReadConfig_rounds, labels, prsInScope, stopped, trackerRules
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, itemNumber, mode, stopped
  Triage->>Triage_agent: ListAttention (list.md, labels, prsInScope, sentListAttention, tracker, trackerRules)
  Triage_agent-->>Triage: list.md, ListAttention_rounds, candidates, sentListAttention, sentListReady
  Triage->>Triage_agent: ListReady (list.md, labels, prsInScope, sentListReady, tracker, trackerRules)
  Triage_agent-->>Triage: list.md, ListReady_rounds, candidates, sentListAttention, sentListReady
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: ReadConfig —failed→ ReadConfigStopped
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: ListAttention —failed→ ListAttentionStopped
  Note over Triage: again: ListReady —failed→ ListReadyStopped
  Note over Triage: Item
  Triage->>Triage_agent: ReadItem (item.md, itemNumber, labels, sentReadItem, tracker, trackerRules)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, conflictingRoles, currentState, itemKind, reporter, reporterReplied, sentReadItem, stopped
  Triage->>role_maintainer: SettleRoles: asks settleRoles
  role_maintainer-->>Triage: answers settleRoles
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Triage->>Triage_agent: Explore (context.md, item.md, repo, sentExplore)
  Triage_agent-->>Triage: context.md, Explore_rounds, implementedAt, sentExplore
  Note over Triage: Evaluate
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, implementedAt, itemKind, note, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recCategory, recState, sentRecommend
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: again: Direct —revisionAsked→ Recommend
  Triage->>Triage_agent: ApplyForAgent (comment.md, category, itemKind, itemNumber, labels, tracker)
  Triage_agent-->>Triage: ApplyForAgent_rounds, commentUrl, labelsNow, stopped, trackerState
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, item.md, shape.md, verification.md, category, grillRecord, itemKind, note, referenceDocs, sentDraftAgentBrief)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, item.md, shape.md, verification.md, category, grillRecord, itemKind, note, referenceDocs, sentDraftHumanBrief)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, item.md, shape.md, verification.md, grillRecord, note, reporter, sentDraftNotes)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, item.md, note, repo, sentDraftImplemented)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, implementedAt, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Triage->>Triage_agent: DraftBugRejection (comment.md, context.md, item.md, shape.md, verification.md, note, sentDraftBugRejection)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Triage->>Triage_agent: DraftOutOfScope (comment.md, context.md, item.md, shape.md, itemNumber, note, referenceDocs, repo, sentDraftOutOfScope, tracker)
  Triage_agent-->>Triage: comment.md, DraftOutOfScope_rounds, outOfScopeFile, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, item.md, shape.md, verification.md, grillRecord, note, sentDraftProgress)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, sentDraftAgentBrief, sentDraftBugRejection, sentDraftHumanBrief, sentDraftImplemented, sentDraftNotes, sentDraftOutOfScope, sentDraftProgress
  Note over Triage: Shape
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, itemKind, itemNumber, note, repo, sentVerify, tracker)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, grillRecord, sentVerify, verification
  Triage->>role_maintainer: Decide: asks decide
  role_maintainer-->>Triage: answers decide
  Triage->>Triage_agent: GrillAsk (context.md, item.md, shape.md, verification.md, grillRecord, note, repo, sentGrillAsk)
  Triage_agent-->>Triage: shape.md, GrillAsk_rounds, docsChanged, questions, sentGrillAsk
  Triage->>role_maintainer: GrillAnswer: asks grillAnswer
  role_maintainer-->>Triage: answers grillAnswer
  Note over Triage: again: Verify —claimFailed→ Decide
  Note over Triage: again: Verify —detailInsufficient→ Decide
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: GrillAsk —shaped→ Decide
  Note over Triage: again: GrillAsk —failed→ GrillAskStopped
  Note over Triage: again: GrillAnswer —answered→ GrillAsk
  Note over Triage: again: GrillAnswer —grillingEnded→ Decide
  Triage->>Triage_agent: ApplyForHuman (comment.md, category, itemKind, itemNumber, labels, tracker)
  Triage_agent-->>Triage: ApplyForHuman_rounds, commentUrl, labelsNow, stopped, trackerState
  Triage->>Triage_agent: ApplyNeedsInfo (comment.md, category, itemKind, itemNumber, labels, tracker)
  Triage_agent-->>Triage: ApplyNeedsInfo_rounds, commentUrl, labelsNow, stopped, trackerState
  Triage->>Triage_agent: Close (comment.md, category, itemKind, itemNumber, labels, tracker)
  Triage_agent-->>Triage: Close_rounds, commentUrl, labelsNow, stopped, trackerState
  Triage->>Triage_agent: CloseOutOfScope (comment.md, category, itemKind, itemNumber, labels, tracker)
  Triage_agent-->>Triage: CloseOutOfScope_rounds, commentUrl, labelsNow, stopped, trackerState
  Triage->>Triage_agent: ApplyNeedsTriage (comment.md, category, itemKind, itemNumber, labels, tracker)
  Triage_agent-->>Triage: ApplyNeedsTriage_rounds, commentUrl, labelsNow, stopped, trackerState
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: again: Request —moveAsked→ Item
  Note over Triage: again: Request —picked→ Item
  Note over Triage: again: Item —prRead→ Mode
  Note over Triage: again: Item —rolesSettled→ Mode
  Note over Triage: again: Explore —alreadyImplemented→ Evaluate
  Note over Triage: again: Explore —failed→ ExploreStopped
  Note over Triage: again: ApplyForAgent —failed→ ApplyForAgentStopped
  Note over Triage: again: DraftAgentBrief —agentBriefDrafted→ ApplyForAgent
  Note over Triage: again: DraftAgentBrief —failed→ DraftAgentBriefStopped
  Note over Triage: again: DraftHumanBrief —failed→ DraftHumanBriefStopped
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: DraftImplemented —failed→ DraftImplementedStopped
  Note over Triage: again: DraftBugRejection —explanationDrafted→ Close
  Note over Triage: again: DraftBugRejection —failed→ DraftBugRejectionStopped
  Note over Triage: again: DraftOutOfScope —failed→ DraftOutOfScopeStopped
  Note over Triage: again: DraftProgress —nothingToAdd→ ApplyNeedsTriage
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: Shape —outcomeChosen→ Transition
  Note over Triage: again: Transition —replyMissing→ ConfirmUnusual
  Note over Triage: again: Transition —usual→ Route
  Note over Triage: again: ApplyForHuman —failed→ ApplyForHumanStopped
  Note over Triage: again: ApplyNeedsInfo —failed→ ApplyNeedsInfoStopped
  Note over Triage: again: Close —failed→ CloseStopped
  Note over Triage: again: CloseOutOfScope —failed→ CloseOutOfScopeStopped
  Note over Triage: again: ApplyNeedsTriage —failed→ ApplyNeedsTriageStopped
  Note over Triage: again: ConfirmUnusual —transitionApproved→ Route
  Note over Triage: again: ConfirmUnusual —transitionRefused→ Evaluate
```

