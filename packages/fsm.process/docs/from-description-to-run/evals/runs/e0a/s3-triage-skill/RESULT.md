# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4021 lines) into 146 files (31112 lines). 103 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 171 pairs, 58 covering routes; 23 ms)
cases: ok (59 table leaves, 18006 cases, 66 from cases.json; 1272 ms)
  paths-needed: 24 crossings, 24 covered, 0 no path checks; keep 3 of 104 paths: answer-round-answered-asked-again, list-items-check-failed, real-as-given
  branches: 18 decision branches, 18 taken by a path
PASS       answer-round-answered-asked-again (readyForAgent)
PASS       answer-round-answered (readyForAgent)
PASS       answer-round-cancelled (cancelled)
PASS       apply-role-check-failed (stopped)
PASS       apply-role-failed (stopped)
PASS       as-given (readyForAgent)
PASS       ask-brief-brief-wanted (readyForAgent)
PASS       ask-brief-cancelled (cancelled)
PASS       ask-why-cancelled (cancelled)
PASS       brief-agent-check-failed (stopped)
PASS       brief-agent-failed (stopped)
PASS       brief-human-check-failed (stopped)
PASS       brief-human-failed (stopped)
PASS       cancelled (cancelled)
PASS       close-wontfix-check-failed (stopped)
PASS       close-wontfix-failed (stopped)
PASS       confirm-close-cancelled-2 (cancelled)
PASS       confirm-close-cancelled (cancelled)
PASS       confirm-draft-cancelled (cancelled)
PASS       confirm-move-cancelled (cancelled)
PASS       confirm-move-move-confirmed-sets (needsTriage)
PASS       confirm-unusual-cancelled-2 (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-transition-confirmed (readyForAgent)
PASS       direct-cancelled (cancelled)
PASS       direct-override-asked-sets-2 (needsTriage)
PASS       direct-verify-asked-sets-2 (readyForAgent)
PASS       direct-verify-asked-sets (readyForAgent)
PASS       direct-wontfix-asked (wontfix)
PASS       draft-explanation-check-failed (stopped)
PASS       draft-explanation-failed (stopped)
PASS       draft-explanation-revised (wontfix)
PASS       draft-implemented-check-failed (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-implemented-revised (wontfix)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-progress-progress-told (needsTriage)
PASS       draft-progress-revised (needsTriage)
PASS       find-attention-check-failed (stopped)
PASS       find-attention-failed (stopped)
PASS       gather-check-failed (stopped)
PASS       gather-failed (stopped)
PASS       gather-gathered-sets (needsTriage)
PASS       grill-round-check-failed (stopped)
PASS       grill-round-failed (stopped)
PASS       grill-round-revised (readyForAgent)
PASS       grill-round-shaped (readyForAgent)
PASS       interpret-failed (stopped)
PASS       interpret-revised (nothingWaiting)
PASS       keep-in-triage-check-failed (stopped)
PASS       keep-in-triage-failed (stopped)
PASS       list-items-check-failed (stopped)
PASS       list-items-failed (stopped)
PASS       list-items-nothing-waiting (nothingWaiting)
PASS       list-items-revised (listed)
PASS       listed (listed)
PASS       move-kind-to-agent (readyForAgent)
PASS       needs-info (needsInfo)
PASS       needs-triage (needsTriage)
PASS       not-found (notFound)
PASS       not-understood (notUnderstood)
PASS       nothing-waiting (nothingWaiting)
PASS       outcome-human-brief-ready-for-human (readyForHuman)
PASS       outcome-info-needed-needs-info (needsInfo)
PASS       override-brief-check-failed (stopped)
PASS       override-brief-failed (stopped)
PASS       override-notes-check-failed (stopped)
PASS       override-notes-failed (stopped)
PASS       pick-cancelled (cancelled)
PASS       pick-picked (needsTriage)
PASS       read-item-check-failed (stopped)
PASS       read-item-failed (stopped)
PASS       recommend-check-failed (stopped)
PASS       recommend-failed (stopped)
PASS       record-rejection-check-failed (stopped)
PASS       record-rejection-failed (stopped)
PASS       record-rejection-revised (wontfix)
PASS       resolve-conflict-conflict-settled (needsTriage)
PASS       settle-cancelled (cancelled)
PASS       settle-grill-asked-sets-2 (readyForAgent)
PASS       settle-grill-asked-sets (readyForAgent)
PASS       setup-needed (setupNeeded)
PASS       stopped (stopped)
PASS       transition-unusual-outcome-bug-rejected (wontfix)
PASS       transition-unusual-outcome-enhancement-rejected (wontfix)
PASS       transition-unusual-outcome-implemented (wontfix)
PASS       transition-unusual-outcome-still-in-triage (needsTriage)
PASS       transition-usual-outcome-bug-rejected (wontfix)
PASS       transition-usual-outcome-enhancement-rejected (wontfix)
PASS       transition-usual-outcome-implemented (wontfix)
PASS       verify-check-failed (stopped)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-failed (stopped)
PASS       verify-insufficient-detail (readyForAgent)
PASS       verify-revised (readyForAgent)
PASS       which-way-override-to-human-ready-for-human (readyForHuman)
PASS       which-way-triage-move-kind-to-agent (readyForAgent)
PASS       which-way-triage-needs-info (needsInfo)
PASS       wontfix-asked-again (wontfix)
PASS       wontfix (wontfix)
  unproved  Triage: 9 of 171 pair(s) no path's trace takes, each on a covering route: ItemState/ResolveConflict:reask, Move/ConfirmMove:reask, Attention/Pick:reask, ConfirmDraft:reask, Evaluate/Direct:reask, Move/AskBrief:reask, Evaluate/ConfirmClose:reask, Verification/Settle:reask, Verification/ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Triage/Drafting: dissolved into its parent: it shares 3 cell(s) inside while 9 cross it (a composite groups states that share cells)
EVENT   Triage/Interpret: unclear → the end notUnderstood: sent as notUnderstood
EVENT   Triage/InterpretStopped: interpretStopped → the end stopped: sent as stopped
EVENT   Triage/FindAttentionStopped: findAttentionStopped → the end stopped: sent as stopped
EVENT   Triage/ListItemsStopped: listItemsStopped → the end stopped: sent as stopped
EVENT   Triage/ReadItemStopped: readItemStopped → the end stopped: sent as stopped
EVENT   Triage/GatherStopped: gatherStopped → the end stopped: sent as stopped
EVENT   Triage/RecommendStopped: recommendStopped → the end stopped: sent as stopped
EVENT   Triage/VerifyStopped: verifyStopped → the end stopped: sent as stopped
EVENT   Triage/GrillRoundStopped: grillRoundStopped → the end stopped: sent as stopped
EVENT   Triage/BriefAgentStopped: briefAgentStopped → the end stopped: sent as stopped
EVENT   Triage/BriefHumanStopped: briefHumanStopped → the end stopped: sent as stopped
EVENT   Triage/DraftNotesStopped: draftNotesStopped → the end stopped: sent as stopped
EVENT   Triage/DraftProgressStopped: draftProgressStopped → the end stopped: sent as stopped
EVENT   Triage/DraftImplementedStopped: draftImplementedStopped → the end stopped: sent as stopped
EVENT   Triage/DraftExplanationStopped: draftExplanationStopped → the end stopped: sent as stopped
EVENT   Triage/RecordRejectionStopped: recordRejectionStopped → the end stopped: sent as stopped
EVENT   Triage/OverrideNotesStopped: overrideNotesStopped → the end stopped: sent as stopped
EVENT   Triage/OverrideBriefStopped: overrideBriefStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyRoleStopped: applyRoleStopped → the end stopped: sent as stopped
EVENT   Triage/KeepInTriageStopped: keepInTriageStopped → the end stopped: sent as stopped
EVENT   Triage/CloseWontfixStopped: closeWontfixStopped → the end stopped: sent as stopped
```

## Findings

None is open. The compiler dropped 24 path(s) its own data could not take (Notes below); a way no path takes stands in the checks above as `unproved`.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `needs-triage` | `needsTriage` | the shortest route to the end `needsTriage` |
| `wontfix` | `wontfix` | the shortest route to the end `wontfix` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `not-found` | `notFound` | the shortest route to the end `notFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `pick-picked` | `needsTriage` | `Pick` sends `picked` back to `ReadItem` once |
| `resolve-conflict-conflict-settled` | `needsTriage` | `ResolveConflict` sends `conflictSettled` back to `WhichWay` once |
| `grill-round-shaped` | `readyForAgent` | `GrillRound` sends `shaped` back to `Settle` twice, the second round with the same answers |
| `answer-round-answered` | `readyForAgent` | `AnswerRound` sends `answered` back to `GrillRound` twice, the second round with the same answers |
| `confirm-unusual-transition-confirmed` | `readyForAgent` | `ConfirmUnusual` sends `transitionConfirmed` back to `Outcome` once |
| `draft-progress-progress-told` | `needsTriage` | `DraftProgress` sends `progressTold` back to `KeepInTriage` once |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `FindAttention` |
| `list-items-revised` | `listed` | the check sends a malformed answer back once: `ListItems` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `BriefAgent`, `ApplyRole` |
| `grill-round-revised` | `readyForAgent` | the check sends a malformed answer back once: `GrillRound` |
| `draft-progress-revised` | `needsTriage` | the check sends a malformed answer back once: `DraftProgress` |
| `draft-implemented-revised` | `wontfix` | the check sends a malformed answer back once: `DraftImplemented`, `CloseWontfix` |
| `draft-explanation-revised` | `wontfix` | the check sends a malformed answer back once: `DraftExplanation` |
| `record-rejection-revised` | `wontfix` | the check sends a malformed answer back once: `RecordRejection` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `find-attention-check-failed` | `stopped` | `FindAttention` sends `checkFailed` |
| `find-attention-failed` | `stopped` | `FindAttention` sends `failed` |
| `pick-cancelled` | `cancelled` | `Pick` sends `cancelled`, declined |
| `list-items-nothing-waiting` | `nothingWaiting` | `ListItems` sends `nothingWaiting` |
| `list-items-check-failed` | `stopped` | `ListItems` sends `checkFailed` |
| `list-items-failed` | `stopped` | `ListItems` sends `failed` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `stopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `stopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` |
| `direct-wontfix-asked` | `wontfix` | `Direct` sends `wontfixAsked` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `confirm-close-cancelled` | `cancelled` | `ConfirmClose` sends `cancelled` |
| `confirm-close-cancelled-2` | `cancelled` | `ConfirmClose` sends `cancelled`, declined |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-insufficient-detail` | `readyForAgent` | `Verify` sends `insufficientDetail` |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `grill-round-check-failed` | `stopped` | `GrillRound` sends `checkFailed` |
| `grill-round-failed` | `stopped` | `GrillRound` sends `failed` |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled` |
| `confirm-unusual-cancelled-2` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `confirm-move-cancelled` | `cancelled` | `ConfirmMove` sends `cancelled`, declined |
| `move-kind-to-agent` | `readyForAgent` | `MoveKind` sends `toAgent` |
| `ask-brief-brief-wanted` | `readyForAgent` | `AskBrief` sends `briefWanted` |
| `ask-brief-cancelled` | `cancelled` | `AskBrief` sends `cancelled`, declined |
| `ask-why-cancelled` | `cancelled` | `AskWhy` sends `cancelled`, declined |
| `brief-agent-check-failed` | `stopped` | `BriefAgent` sends `checkFailed` |
| `brief-agent-failed` | `stopped` | `BriefAgent` sends `failed` |
| `brief-human-check-failed` | `stopped` | `BriefHuman` sends `checkFailed` |
| `brief-human-failed` | `stopped` | `BriefHuman` sends `failed` |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `draft-implemented-check-failed` | `stopped` | `DraftImplemented` sends `checkFailed` |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` |
| `draft-explanation-check-failed` | `stopped` | `DraftExplanation` sends `checkFailed` |
| `draft-explanation-failed` | `stopped` | `DraftExplanation` sends `failed` |
| `record-rejection-check-failed` | `stopped` | `RecordRejection` sends `checkFailed` |
| `record-rejection-failed` | `stopped` | `RecordRejection` sends `failed` |
| `override-notes-check-failed` | `stopped` | `OverrideNotes` sends `checkFailed` |
| `override-notes-failed` | `stopped` | `OverrideNotes` sends `failed` |
| `override-brief-check-failed` | `stopped` | `OverrideBrief` sends `checkFailed` |
| `override-brief-failed` | `stopped` | `OverrideBrief` sends `failed` |
| `confirm-draft-cancelled` | `cancelled` | `ConfirmDraft` sends `cancelled`, declined |
| `apply-role-check-failed` | `stopped` | `ApplyRole` sends `checkFailed` |
| `apply-role-failed` | `stopped` | `ApplyRole` sends `failed` |
| `keep-in-triage-check-failed` | `stopped` | `KeepInTriage` sends `checkFailed` |
| `keep-in-triage-failed` | `stopped` | `KeepInTriage` sends `failed` |
| `close-wontfix-check-failed` | `stopped` | `CloseWontfix` sends `checkFailed` |
| `close-wontfix-failed` | `stopped` | `CloseWontfix` sends `failed` |
| `gather-gathered-sets` | `needsTriage` | `Gather` sets `implementedAt` where `outputs.foundAt == "nowhere"` |
| `direct-verify-asked-sets` | `readyForAgent` | `Direct` sets `direction` where `has(answer.direction)` |
| `direct-verify-asked-sets-2` | `readyForAgent` | `Direct` sets `direction` where not `has(answer.direction)` |
| `direct-override-asked-sets-2` | `needsTriage` | `Direct` sets `direction` where not `has(answer.direction)` |
| `settle-grill-asked-sets` | `readyForAgent` | `Settle` sets `direction` where `has(answer.direction)` |
| `settle-grill-asked-sets-2` | `readyForAgent` | `Settle` sets `direction` where not `has(answer.direction)` |
| `confirm-move-move-confirmed-sets` | `needsTriage` | `ConfirmMove` sets `settledOutcome` where `vars.targetState == "wontfix"` |
| `which-way-triage-move-kind-to-agent` | `readyForAgent` | `WhichWay` sends `triage`, then `MoveKind` sends `toAgent` |
| `transition-unusual-outcome-still-in-triage` | `needsTriage` | `Transition` sends `unusual`, then `Outcome` sends `stillInTriage` |
| `transition-unusual-outcome-implemented` | `wontfix` | `Transition` sends `unusual`, then `Outcome` sends `implemented` |
| `transition-unusual-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `unusual`, then `Outcome` sends `enhancementRejected` |
| `transition-unusual-outcome-bug-rejected` | `wontfix` | `Transition` sends `unusual`, then `Outcome` sends `bugRejected` |
| `transition-usual-outcome-implemented` | `wontfix` | `Transition` sends `usual`, then `Outcome` sends `implemented` |
| `transition-usual-outcome-enhancement-rejected` | `wontfix` | `Transition` sends `usual`, then `Outcome` sends `enhancementRejected` |
| `transition-usual-outcome-bug-rejected` | `wontfix` | `Transition` sends `usual`, then `Outcome` sends `bugRejected` |
| `which-way-triage-needs-info` | `needsInfo` | `WhichWay` sends `triage`, then the end `needsInfo` |
| `which-way-override-to-human-ready-for-human` | `readyForHuman` | `WhichWay` sends `overrideToHuman`, then the end `readyForHuman` |
| `outcome-human-brief-ready-for-human` | `readyForHuman` | `Outcome` sends `humanBrief`, then the end `readyForHuman` |
| `outcome-info-needed-needs-info` | `needsInfo` | `Outcome` sends `infoNeeded`, then the end `needsInfo` |
| `as-given` | `readyForAgent` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `wontfix-asked-again` | `wontfix` | the shortest route to the end `wontfix`; asked again first (a needed answer left blank, a cancel declined): `AskWhy` (speculative) |
| `answer-round-answered-asked-again` | `readyForAgent` | `AnswerRound` sends `answered` back to `GrillRound` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `AnswerRound` (speculative) |

Notes:
- no writer of category before it is read
- path ready-for-agent dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)
- path brief-human-drafted dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path draft-notes-drafted dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path read-item-revised dropped: not realizable by the generated data (Recommend sends revise, not recommended)
- path brief-human-revised dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path draft-notes-revised dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path override-notes-revised dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path override-brief-revised dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path gather-gathered-sets-2 dropped: not realizable by the generated data (Recommend sends revise, not recommended)
- path confirm-draft-override-confirmed-sets dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path confirm-draft-override-confirmed-sets-2 dropped: not realizable by the generated data (ConfirmDraft sends reask, not overrideConfirmed)
- path confirm-draft-override-confirmed-sets-3 dropped: not realizable by the generated data (ConfirmDraft sends reask, not overrideConfirmed)
- path transition-unusual-outcome-info-needed dropped: not realizable by the generated data (ApplyRole sends revise, not readyForAgent)
- path which-way-triage-ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)
- path which-way-override-to-human-needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path which-way-override-ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)
- path which-way-override-needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path transition-unusual-ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)
- path transition-unusual-needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path transition-usual-ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)
- path transition-usual-needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path outcome-human-brief-needs-info dropped: not realizable by the generated data (ApplyRole sends revise, not needsInfo)
- path outcome-info-needed-ready-for-human dropped: not realizable by the generated data (ApplyRole sends revise, not readyForHuman)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-settles` | After the claim is verified, who decides whether the request needs grilling and which outcome is applied? | The maintainer, shown what the check found. Choice: the process has the agent recommend and then "Wait for direction", so a verification result that may change the picture goes back to the maintainer before grilling or an outcome. | assume | Verify leads to the form Settle on every verdict. |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes. The maintainer may stop while the list is waiting for a pick; the run ends as cancelled. No item has been picked, so there is no work in progress and nothing on the tracker changes. This is common practice, not text. | fact | Pick: declining ends the run cancelled. |
| `skip-verification` | May the maintainer have an outcome applied right after the recommendation, without verifying the claim? | Yes, for any outcome. The text says "The maintainer can override at any time" and, for a quick override, "trust them and apply the role directly" and "Skip grilling". The override's own steps still apply: confirm before acting, and for ready-for-agent without grilling, ask whether they want an agent brief. A wontfix still gets the comment its reason calls for. | fact | Direct: overrideAsked goes to WhichWay and through the override's own steps (ConfirmMove and AskBrief, or ConfirmDraft); wontfixAsked goes to ConfirmClose, then to the comment its reason calls for. |
| `unusual` | Which transitions are unusual enough to ask about when a triaged item gets its outcome? | Leaving ready-for-agent, ready-for-human or wontfix, or leaving needs-info before the reporter replied. An unlabeled item reaching its outcome within one triage is not unusual: triaging it is the maintainer's evaluation, so asking again would add nothing. | assume | Transition and ConfirmUnusual after a verification; the messages of ConfirmMove, ConfirmDraft and ConfirmClose flag it on an override. |
| `override-comment` | Does a quick override to needs-info or ready-for-human post the comment that outcome has in a triage? | Yes, the triage notes (needs-info) or the brief (ready-for-human). Include the comment in the confirmation so the maintainer can edit or drop it. Choice: without it the reporter does not know what is being asked, and whoever picks up a ready-for-human item does not know why it needs a person. | assume | WhichWay leads such an override to OverrideNotes or OverrideBrief; ConfirmDraft shows the draft to post, edit or drop; KeepComment hands it to ApplyRole. |
| `after-item` | After an item picked from the list is done, does the run go back to the list? | No, one item per run. Choice: it is the smallest behaviour that satisfies "Let the maintainer pick", and the maintainer can invoke /triage again for the next item. | assume | ApplyRole and CloseWontfix lead to the ends; none goes back to Attention. |

## Outside systems and their fakes

- tracker: The project issue tracker, holding issues and pull requests. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's codebase, with its glossary, ADRs and .out-of-scope knowledge base. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repoPath`.
- reference docs: The skill's two reference documents: AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docsPath`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The maintainer overrides at any time through the outcome each form asks for, or with a new move request: Every decision on an item's state is the maintainer's in the model already. (source: "The maintainer can override at any time")
- An unlabeled item evaluated in the run may go straight to its outcome: The evaluation in the run is what needs-triage stands for. (source: "an unlabeled issue normally goes to `needs-triage` first")
- For an enhancement issue without code, verifying means checking what it says of today's behavior: The source says how only for a bug and a PR. (source: "check that the claim holds up")
- When the maintainer wants a brief on a quick override, the agent drafts it: Agent briefs are the agent's work everywhere else in the source. (source: "ask whether they want to write an agent brief")
- An override to wontfix asks why before closing, unless the maintainer already said: The closing comment depends on the reason. (source: "with the comment depending on *why*")
- When the tracker is down or a step gives no result, the run ends stopped, saying where: The source does not say what happens then. (source: "the project issue tracker")

## Out of scope

- The skill's front matter and how it is invoked: It configures the source's own runtime. (source: "disable-model-invocation: true")
- Waiting for the reporter's reply and moving the item back to needs-triage: It follows the needsInfo end: the next run finds the reply among what needs attention and evaluates the item again. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `look`, `move`, `attention`, `list`, `unclear` |
| `Triage/FindAttention` | triager | small | low | `found`, `nothingWaiting` |
| `Triage/ListItems` | triager | small | low | `listed`, `nothingWaiting` |
| `Triage/ReadItem` | triager | small | low | `itemRead`, `stateConflict`, `notFound` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | normal | medium | `confirmed`, `claimFailed`, `insufficientDetail` |
| `Triage/GrillRound` | triager | big | high | `shaped`, `roundAsked` |
| `Triage/BriefAgent` | triager | normal | medium | `drafted` |
| `Triage/BriefHuman` | triager | normal | medium | `drafted` |
| `Triage/DraftNotes` | triager | normal | medium | `drafted` |
| `Triage/DraftProgress` | triager | normal | medium | `progressTold` |
| `Triage/DraftImplemented` | triager | normal | medium | `closingDrafted` |
| `Triage/DraftExplanation` | triager | normal | medium | `closingDrafted` |
| `Triage/RecordRejection` | triager | normal | medium | `closingDrafted` |
| `Triage/OverrideNotes` | triager | normal | medium | `drafted` |
| `Triage/OverrideBrief` | triager | normal | medium | `drafted` |
| `Triage/ApplyRole` | triager | small | low | `readyForAgent`, `readyForHuman`, `needsInfo` |
| `Triage/KeepInTriage` | triager | small | low | `needsTriage` |
| `Triage/CloseWontfix` | triager | small | low | `wontfix` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4021 lines of JSON; 1 process(es), 59 leaves (20 agent), 66 states with composites;
- library: 146 generated files, 31112 lines; 103 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, listing, number, targetState
  Note over Triage: ItemState
  Triage->>Triage_agent: ReadItem (labelMapping, number, repo, trackerConfig)
  Triage_agent-->>Triage: ReadItem_rounds, conflictingRoles, currentCategory, currentState, itemKind, reporter, reporterReplied
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Note over Triage: Attention
  Triage->>Triage_agent: FindAttention (labelMapping, repo, trackerConfig)
  Triage_agent-->>Triage: FindAttention_rounds, items
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: FindAttention —failed→ FindAttentionStopped
  Triage->>Triage_agent: ListItems (overview.md, labelMapping, listing, repo, sentListItems, trackerConfig)
  Triage_agent-->>Triage: overview.md, ListItems_rounds, sentListItems
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (context.md, itemKind, number, repo, repoPath, reporterReplied, sentGather)
  Triage_agent-->>Triage: context.md, Gather_rounds, foundAt, implementedAt, sentGather
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, currentCategory, currentState, implementedAt, itemKind, sentRecommend)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState, sentRecommend
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>role_maintainer: ConfirmClose: asks confirmClose
  role_maintainer-->>Triage: answers confirmClose
  Note over Triage: again: Gather —failed→ GatherStopped
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Triage->>Triage_agent: OverrideNotes (comment.md, context.md, direction, number, repo, reporter, sentOverrideNotes)
  Triage_agent-->>Triage: comment.md, OverrideNotes_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: OverrideBrief (comment.md, context.md, direction, docsPath, itemKind, number, repo, repoPath, sentOverrideBrief)
  Triage_agent-->>Triage: comment.md, OverrideBrief_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Note over Triage: Move
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Triage->>role_maintainer: AskBrief: asks askBrief
  role_maintainer-->>Triage: answers askBrief
  Triage->>role_maintainer: AskWhy: asks askWhy
  role_maintainer-->>Triage: answers askWhy
  Note over Triage: Verification
  Triage->>Triage_agent: Verify (context.md, verification.md, category, direction, itemKind, number, repo, repoPath, sentVerify)
  Triage_agent-->>Triage: verification.md, Verify_rounds, claimVerdict, codePath, sentVerify
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Note over Triage: Grilling
  Triage->>Triage_agent: GrillRound (context.md, grilling.md, verification.md, direction, repoPath, roundAnswers, roundQuestions, sentGrillRound)
  Triage_agent-->>Triage: grilling.md, GrillRound_rounds, roundQuestions, sentGrillRound
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: GrillRound —failed→ GrillRoundStopped
  Note over Triage: again: AnswerRound —answered→ GrillRound
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —insufficientDetail→ Settle
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: Grilling —shaped→ Settle
  Triage->>role_maintainer: ConfirmDraft: asks confirmDraft
  role_maintainer-->>Triage: answers confirmDraft
  Triage->>Triage_agent: KeepInTriage (comment.md, category, itemKind, labelMapping, number, repo)
  Triage_agent-->>Triage: KeepInTriage_rounds, commentUrl, roleDifference, stateNow
  Triage->>Triage_agent: ApplyRole (comment.md, category, itemKind, labelMapping, number, repo, settledOutcome)
  Triage_agent-->>Triage: ApplyRole_rounds, commentUrl, roleDifference, stateNow
  Triage->>Triage_agent: BriefAgent (comment.md, context.md, grilling.md, verification.md, category, direction, docsPath, itemKind, number, repo, repoPath, sentBriefAgent)
  Triage_agent-->>Triage: comment.md, BriefAgent_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: BriefHuman (comment.md, context.md, grilling.md, verification.md, category, direction, docsPath, itemKind, number, repo, repoPath, sentBriefHuman)
  Triage_agent-->>Triage: comment.md, BriefHuman_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, verification.md, direction, number, repo, reporter, sentDraftNotes)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, verification.md, direction, number)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, direction, implementedAt, number, repo, repoPath, sentDraftImplemented)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, implementedAt, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: RecordRejection (comment.md, context.md, grilling.md, verification.md, direction, docsPath, number, repo, repoPath, sentRecordRejection)
  Triage_agent-->>Triage: comment.md, RecordRejection_rounds, kbFile, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: DraftExplanation (comment.md, context.md, grilling.md, verification.md, direction, number, repo, sentDraftExplanation)
  Triage_agent-->>Triage: comment.md, DraftExplanation_rounds, sentBriefAgent, sentBriefHuman, sentDraftExplanation, sentDraftImplemented, sentDraftNotes, sentOverrideBrief, sentOverrideNotes, sentRecordRejection
  Triage->>Triage_agent: CloseWontfix (comment.md, category, itemKind, labelMapping, number, repo)
  Triage_agent-->>Triage: CloseWontfix_rounds, closed, commentUrl, roleDifference, stateNow
  Note over Triage: again: Interpret —move→ ItemState
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: ItemState —conflictSettled→ WhichWay
  Note over Triage: again: Attention —picked→ ItemState
  Note over Triage: again: ListItems —failed→ ListItemsStopped
  Note over Triage: again: Evaluate —overrideAsked→ WhichWay
  Note over Triage: again: OverrideNotes —failed→ OverrideNotesStopped
  Note over Triage: again: OverrideBrief —drafted→ ConfirmDraft
  Note over Triage: again: OverrideBrief —failed→ OverrideBriefStopped
  Note over Triage: again: Move —briefWanted→ Outcome
  Note over Triage: again: Move —whyGiven→ Outcome
  Note over Triage: again: Verification —usual→ Outcome
  Note over Triage: again: Verification —transitionConfirmed→ Outcome
  Note over Triage: again: KeepInTriage —failed→ KeepInTriageStopped
  Note over Triage: again: ApplyRole —failed→ ApplyRoleStopped
  Note over Triage: again: BriefAgent —drafted→ ApplyRole
  Note over Triage: again: BriefAgent —failed→ BriefAgentStopped
  Note over Triage: again: BriefHuman —drafted→ ApplyRole
  Note over Triage: again: BriefHuman —failed→ BriefHumanStopped
  Note over Triage: again: DraftNotes —drafted→ ApplyRole
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: DraftProgress —progressTold→ KeepInTriage
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: DraftImplemented —failed→ DraftImplementedStopped
  Note over Triage: again: RecordRejection —closingDrafted→ CloseWontfix
  Note over Triage: again: RecordRejection —failed→ RecordRejectionStopped
  Note over Triage: again: DraftExplanation —closingDrafted→ CloseWontfix
  Note over Triage: again: DraftExplanation —failed→ DraftExplanationStopped
  Note over Triage: again: KeepComment —commentKept→ ApplyRole
  Note over Triage: again: CloseWontfix —failed→ CloseWontfixStopped
```

