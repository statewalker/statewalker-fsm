# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4351 lines) into 150 files (36805 lines). 112 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Triage/process.fsm.json: Round.stateNamed "The maintainer stopped the grilling and named a state." joins two facts ("and named"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Round.stopped "The maintainer stopped the grilling and named no state." joins two facts ("and named"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Triage 164 pairs, 65 covering routes; 35 ms)
cases: ok (52 table leaves, 39133 cases, 79 from cases.json; 3168 ms)
  paths-needed: 33 crossings, 33 covered, 0 no path checks; keep 5 of 113 paths: judge-too-vague, list-waiting-failed, no-change, real-as-given, round-state-named-sets-closing
  branches: 32 decision branches, 31 taken by a path
  BRANCH      Triage/Path:closesNow: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       agent-brief-failed (workStopped)
PASS       agent-brief-stopped (workStopped)
PASS       answered (answered)
PASS       apply-failed (workStopped)
PASS       apply-held-back (workStopped)
PASS       apply-stopped (workStopped)
PASS       apply-tracker-down (workStopped)
PASS       as-given (readyForAgent)
PASS       brief-wanted-brief-unanswered (noChange)
PASS       brief-wanted-brief-unwanted-sets (readyForAgent)
PASS       brief-wanted-brief-wished-sets (readyForAgent)
PASS       close-note-closing-drafted (closed)
PASS       close-note-failed (workStopped)
PASS       close-note-revised (closed)
PASS       close-note-stopped (workStopped)
PASS       closed (closed)
PASS       confirm-move-confirmed-sets (leftInTriage)
PASS       confirm-move-corrected-sets (leftInTriage)
PASS       confirm-move-corrected (leftInTriage)
PASS       confirm-move-refused-2 (noChange)
PASS       confirm-move-refused (noChange)
PASS       confirm-unusual-unusual-left (noChange)
PASS       conflict-conflicting-left-in-triage (leftInTriage)
PASS       conflict-conflicting-waiting-on-reporter (waitingOnReporter)
PASS       direct-directed-arm-1-unverified (workStopped)
PASS       direct-undirected (noChange)
PASS       doubt-vague-against-left-in-triage (leftInTriage)
PASS       doubt-vague-against-ready-for-human (readyForHuman)
PASS       doubt-vague-against-waiting-on-reporter (waitingOnReporter)
PASS       doubt-vague-against (readyForAgent)
PASS       doubt-vague-as-agreed (waitingOnReporter)
PASS       explore-failed (workStopped)
PASS       explore-stopped (workStopped)
PASS       grill-changed (readyForAgent)
PASS       grill-failed (workStopped)
PASS       grill-revised (readyForAgent)
PASS       grill-stopped (workStopped)
PASS       human-brief-failed (workStopped)
PASS       human-brief-revised (readyForHuman)
PASS       human-brief-stopped (workStopped)
PASS       interpret-check-failed (workStopped)
PASS       interpret-failed (workStopped)
PASS       interpret-revised (nothingWaiting)
PASS       judge-clear-enough (readyForAgent)
PASS       judge-failed (workStopped)
PASS       judge-revised (readyForAgent)
PASS       judge-stopped (workStopped)
PASS       judge-too-vague (readyForAgent)
PASS       landed-other-state (workStopped)
PASS       left-in-triage (leftInTriage)
PASS       list-waiting-failed (workStopped)
PASS       list-waiting-stopped (workStopped)
PASS       list-waiting-tracker-down (workStopped)
PASS       lookup-failed (workStopped)
PASS       lookup-revised (answered)
PASS       lookup-stopped (workStopped)
PASS       lookup-tracker-down (workStopped)
PASS       mark-triage-failed (workStopped)
PASS       mark-triage-stopped (workStopped)
PASS       mark-triage-tracker-down (workStopped)
PASS       no-change (noChange)
PASS       not-found (notFound)
PASS       not-understood (notUnderstood)
PASS       notes-failed (workStopped)
PASS       notes-revised (waitingOnReporter)
PASS       notes-stopped (workStopped)
PASS       nothing-waiting (nothingWaiting)
PASS       partial-note-failed (workStopped)
PASS       partial-note-revised (leftInTriage)
PASS       partial-note-stopped (workStopped)
PASS       path-fleshable-ready-for-human (readyForHuman)
PASS       path-fleshable-waiting-on-reporter (waitingOnReporter)
PASS       path-supported-closed (closed)
PASS       path-supported (readyForAgent)
PASS       read-item-failed (workStopped)
PASS       read-item-stopped (workStopped)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       recommend-failed (workStopped)
PASS       recommend-stopped (workStopped)
PASS       round-round-answered-asked-again (readyForAgent)
PASS       round-round-answered (readyForAgent)
PASS       round-run-ended-2 (noChange)
PASS       round-run-ended (noChange)
PASS       round-state-named-sets-2-staying (leftInTriage)
PASS       round-state-named-sets-closing (closed)
PASS       round-state-named (readyForAgent)
PASS       round-stopped-sets-2 (leftInTriage)
PASS       round-stopped (leftInTriage)
PASS       scope-note-failed (workStopped)
PASS       scope-note-stopped (workStopped)
PASS       settle-state-unsettled (noChange)
PASS       setup-needed (setupNeeded)
PASS       standing-stale-kind-agent-next (readyForAgent)
PASS       standing-stale-kind-human-next (readyForHuman)
PASS       standing-stale-kind-reporter-next (waitingOnReporter)
PASS       standing-stale-kind-staying (leftInTriage)
PASS       standing-under-triage-kind-human-next (readyForHuman)
PASS       transition-unusual-doubt-vague-as-agreed (waitingOnReporter)
PASS       transition-unusual-left-in-triage (leftInTriage)
PASS       transition-unusual-path-fleshable (readyForAgent)
PASS       transition-unusual-path-unverified (readyForAgent)
PASS       verify-failed (workStopped)
PASS       verify-refuted (readyForAgent)
PASS       verify-revised (readyForAgent)
PASS       verify-shifted (readyForAgent)
PASS       verify-stopped (workStopped)
PASS       verify-tracker-down (workStopped)
PASS       waiting-on-reporter (waitingOnReporter)
PASS       wish-left-open-ready-for-human (readyForHuman)
PASS       wish-left-open-waiting-on-reporter (waitingOnReporter)
PASS       work-stopped (workStopped)
  unproved  Triage: 10 of 164 pair(s) no path's trace takes, each on a covering route: Item/ReadItem:pullRead, Attention/PickItem:picked, Attention/PickItem:reask, Item/SettleState:reask, ConfirmMove:reask, Comment/BriefWanted:reask, Direction/Direct:reask, Path:closesNow, Direction/ConfirmUnusual:directionReopened, Direction/ConfirmUnusual:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Triage/PickItem: no generated path sends picked (a path made for it stops: Direct sends reask, not directed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: Triage/ReadItem (no generated path sends pullRead); Triage/ConfirmUnusual (no generated path sends directionReopened); Triage/Path (no generated path sends closesNow)
PHASE   Triage/Closing: dissolved into its parent: it shares 4 cell(s) inside while 13 cross it (a composite groups states that share cells)
EVENT   Triage/Setup: unconfigured → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Interpret: unclear → the end notUnderstood: sent as notUnderstood
EVENT   Triage/PickItem: nonePicked → the end noChange: sent as noChange
EVENT   Triage/SettleState: unsettled → the end noChange: sent as noChange
EVENT   Triage/ConfirmMove: refused → the end noChange: sent as noChange
EVENT   Triage/Direct: undirected → the end noChange: sent as noChange
EVENT   Triage/ConfirmUnusual: unusualLeft → the end noChange: sent as noChange
EVENT   Triage/Round: runEnded → the end noChange: sent as noChange
EVENT   Triage/BriefWanted: briefUnanswered → the end noChange: sent as noChange
EVENT   Triage/Landed: agentReady → the end readyForAgent: sent as readyForAgent
EVENT   Triage/Landed: humanReady → the end readyForHuman: sent as readyForHuman
EVENT   Triage/Landed: infoAsked → the end waitingOnReporter: sent as waitingOnReporter
EVENT   Triage/Landed: closedAsWontfix → the end closed: sent as closed
EVENT   Triage/Landed: kept → the end leftInTriage: sent as leftInTriage
EVENT   Triage/Tell: told → the end workStopped: sent as workStopped
```

## Acceptance criteria nothing proves

- `Triage/Lookup`: report answers from what the tracker shows.
- `Triage/ReadItem`: Earlier notes and the reporter's answers since are in item.md.
- `Triage/ReadItem`: The kind returned is the one the tracker shows.
- `Triage/Verify`: The claim was tried by running it, not only by reading.
- `Triage/Judge`: The verdict follows from whether a brief could be written without guessing.
- `Triage/Grill`: Terms and decisions that landed are in GLOSSARY.md and the ADRs.
- `Triage/Notes`: Each question is specific and actionable.
- `Triage/CloseNote`: It points to the existing code, or explains politely.
- `Triage/Apply`: The item carries one category role, and is closed only as wontfix.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 0 | 0 | 0 |
| 1 | results | 7 | 3 | 0 |
| 1 | words | 2 | 6 | 0 |
| 2 | results | 0 | 1 | 0 |
| 2 | words | 1 | 1 | 0 |

Sent to the writer:

- high `Triage/Direction/Recommend`: On an item with earlier triage notes, the maintainer is shown only recommendation.md before deciding. Nothing asks Recommend to include what was established before, what the reporter has answered since, or what is still open. A resumed session can therefore go to a direction, and straight on to posting, without the maintainer seeing the updated picture. (it says: "read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing.") Suggested: Have the Recommend prompt require, when item.md holds earlier notes, a section on what was established, which questions the reporter has answered and with what, and which are still open.
- high `Triage/Verify`: When Verify returns confirmed, or detailMissing with needs-info already directed, the run goes through Path to grilling or the comment and then Apply, and the maintainer is never told what happened. verification.md is shown in no ask, and Apply neither reads it nor is asked to report it. The final report names only what was posted, labelled or closed, and with a role-only or closing comment the result may appear nowhere the maintainer sees. (it says: "Report what happened: confirmed (with code path), failed, or insufficient detail") Suggested: Carry the verification result, with the code path, to the maintainer: give Apply verification.md and have it open report with what happened, and show it in the Round ask when a grilling follows.
- high `Triage/Direction/Recommend`: Explore writes where it looked into findings.md, but no one shows that file to the maintainer. recommendation.md is asked only for a codebase summary and whether the request is implemented, and neither Direct nor the final report carries the search locations. The maintainer accepts "not implemented" without knowing what was searched. (it says: "search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked.") Suggested: Have the Recommend prompt copy the "Where I looked" list from findings.md into recommendation.md.
- medium `Triage/Apply`: Apply posts a comment and commits the scope entry, yet its prompt, unlike the others, has no instruction to look up what is already there. If its answer is refused (for example appliedState is not one canonical role) or the step is run again, the agent follows "post it word for word" again and can post the comment twice. It can also take its own label changes for someone else's and return heldBack although the outcome was applied. Suggested: Add to the Apply prompt: first see what an earlier call of this run already wrote, posted, labelled or closed, do only what is missing, and do not treat those changes as someone else's.
- medium `Triage/Direction/Direct`: In the triage route the maintainer may direct any state, including an unusual move such as from wontfix or ready-for-human on an already labelled item. The ask shows neither the current state roles nor any flag, and Recommend flags only its own recommendation. The run then applies the unusual transition without asking. (it says: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding.") Suggested: Show the current state role in the Direct ask and, when the chosen transition is unusual, ask for confirmation as ConfirmMove does.
- low `Triage/Grilling/Judge`: Judge's reason for finding the request too vague is stored in judgement, which Grill does not receive. Grill can find nothing open and return settled, so the brief is written over the gap Judge found and nobody is told of it. (it says: "If the request needs fleshing out") Suggested: Make judgement an input of Grill and tell it to settle or ask about each gap named there.
- low `Triage/ConfirmMove`: For a direct wontfix on an enhancement, the confirmation names the role change, a comment and the close, but not that an .out-of-scope/ file will be written and committed. The maintainer confirms without being told of that repository change. (it says: "Confirm what you're about to do (role changes, comment, close), then act.") Suggested: When the direction is wontfix and the category is enhancement, say in the confirmation that a rejection not marked implemented also writes and commits an .out-of-scope/ entry.
- medium `Triage/ConfirmMove`: A note typed with "correct" is stored, then the form is shown again without it. Answering "yes" with the note left blank sets `note` to "", so the reason or instruction given with the correction never reaches the brief, notes or closing comment. Suggested: On `confirmed` and `corrected`, keep the previous note when the form's note is blank (declaring `note` as an optional input of ConfirmMove).
- low `Triage/Comment/BriefWanted`: A comment typed on the brief question replaces `note`, so whatever the maintainer wrote on the ConfirmMove form is lost and AgentBrief sees only the later remark. Suggested: Append the BriefWanted comment to the existing note, and leave the note as it is when the comment is blank.
- low `Triage/Direction/Direct`: Direct now appends each new note to the earlier ones but, unlike ConfirmMove, does not show them. After ConfirmUnusual `change`, or after a failed verification, a note written for the dropped direction stays unseen in `note` and reaches the brief or closing comment drafted for the new one. Suggested: Show the note so far in the Direct message and say there that it will be used with the new direction, or keep only what is written for the current direction.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Triage/Item/MarkTriage`: An unlabeled or answered needs-info item is relabelled needs-triage before the recommendation. If the maintainer then declines at Direct or ends the grilling, report says only that no outcome was applied and nothing was posted, and a later stop or Apply report does not mention the earlier relabelling either. The run has changed the tracker and does not say so. (it says: "Confirm what you're about to do (role changes, comment, close), then act.") Suggested: Record that MarkTriage relabelled the item, and add that to every later report and to stopped.md ("the item was moved to needs-triage").
- low `Triage/Grilling/Round`: When the maintainer stops the grilling and gives answers with the stop, the run leaves for Comment without going back to Grill. Those last decisions never reach established.md, GLOSSARY.md or the ADRs; only the comment drafters see roundAnswers. (it says: "updating `GLOSSARY.md`/ADRs inline as decisions land") Suggested: On a stop that carries answers, pass once through a step that records them in established.md, GLOSSARY.md and the ADRs before the comment.
- low `Triage/Apply`: Grill edits GLOSSARY.md and the ADRs in the repository, but only the ended-run report mentions such edits. After a completed triage, or a stop written to stopped.md, the maintainer is not told which repository files were changed. (it says: "updating `GLOSSARY.md`/ADRs inline as decisions land") Suggested: Have Grill return the files it changed, and include them in the final report and in stopped.md.
- medium `Triage/Path`: A grilling asked for on the Direct form is dropped unless the state is ready-for-agent, ready-for-human, or needs-info with a confirmed claim. With needs-triage and "grill" (or needs-info after a failed or insufficient check), `fleshable` is false, so the run posts its comment and ends without asking a single question. (it says: "the maintainer can tell it to skip or to grill") Suggested: Make `fleshable` also hold when grillWish is "grill" and no grilling has been held, for every direction that does not close now (or have the form refuse "grill" where it cannot be done).
- medium `Triage/Direction/Direct`: When Direct is asked again (verification shifted or refuted, or grilling changed), nothing of the earlier answer is carried over. `note` becomes "" unless retyped, grilling defaults back to "asNeeded" (so an earlier "skip" can be followed by a grilling), and the category default is the one the new Recommend wrote over the maintainer's, since Recommend is not given it. (it says: "the maintainer can tell it to skip or to grill") Suggested: Prefill grilling and note from the previous answer, keep a blank note from erasing the earlier one, and give Recommend the directed category and note.
- medium `Triage/Interpret`: Only the item number and state are taken from `request`, and no later state reads it. After "move #42 to wontfix, we will not support IE", `note` is empty unless the maintainer types the reason again, so CloseNote or ScopeNote makes up an explanation and posts it (and, for an enhancement, records it in `.out-of-scope/`). (it says: "Interpret the request and act.") Suggested: Have Interpret keep what the maintainer said beyond the item and state, prefill the note on the ConfirmMove and Direct forms with it, and pass it on.
- medium `Triage/Grilling/Round`: Stopping the grilling with state wontfix sets closeReason to "rejected" without asking why. If the grilling showed the behaviour already exists, or that the earlier rejection still stands, an enhancement still goes to ScopeNote as a new rejection, and an already built one is written to `.out-of-scope/`. (it says: "do **not** write to `.out-of-scope/` (that KB is for *rejected* requests, not built ones)") Suggested: Ask for the close reason on the Round form when the named state is wontfix, and set closeReason from it.
- low `Triage/Direction/Direct`: If the maintainer declines the second Direct form after a grilling or a verification that changed the recommendation, the report says only "No direction was given: no outcome was applied." What they settled in the rounds is neither reported nor posted, although the contract says a noChange report says what had been resolved. (it says: "Tell the maintainer what had been resolved, so they can ask for it to be saved as triage notes if they want it.") Suggested: Include established.md (and what verification found) in the report of Direct's `noChange` event, as Round's does.
- low `Triage/Grilling/Round`: Answers given together with "stop" go to roundAnswers and into the comment, but Grill is not visited again. Decisions landed by that last answer never reach GLOSSARY.md or the ADRs, or established.md. (it says: "updating `GLOSSARY.md`/ADRs inline as decisions land") Suggested: When stop carries answers, have Grill take them in without asking a further round before going on to Comment.
- medium `Triage/Grilling/Round`: The new unusual-transition check runs only after Direct, so a state named when stopping a grilling goes straight to Comment and Apply. For example, an item in needs-info with no reply, directed to needs-info with a confirmed claim and then grilled, can be stopped with ready-for-agent or wontfix. That state is posted and applied without the current role being shown or the transition flagged. (it says: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding.") Suggested: When Round names a state, send it through the same Transition and ConfirmUnusual check (changing the direction reopens the choice) before Comment.
- medium `Triage/Grilling/Round`: A state named when stopping the grilling goes straight to Comment and Apply without passing the new unusual-transition check. An item already at `ready-for-agent`, directed to `ready-for-agent` (read as usual) and grilled, can be stopped with `wontfix` or `needs-info`; the role is then changed, or the item closed, with the maintainer never told the move is unusual. (it says: "flag transitions that look unusual and ask before proceeding") Suggested: Send `stateNamed` through the same Transition and ConfirmUnusual check before Comment.

## Findings

- untested `cover:Triage/PickItem`: no generated path sends picked (a path made for it stops: Direct sends reask, not directed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: Triage/ReadItem (no generated path sends pullRead); Triage/ConfirmUnusual (no generated path sends directionReopened); Triage/Path (no generated path sends closesNow)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `ready-for-human` | `readyForHuman` | the shortest route to the end `readyForHuman` |
| `waiting-on-reporter` | `waitingOnReporter` | the shortest route to the end `waitingOnReporter` |
| `closed` | `closed` | the shortest route to the end `closed` |
| `left-in-triage` | `leftInTriage` | the shortest route to the end `leftInTriage` |
| `answered` | `answered` | the shortest route to the end `answered` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `no-change` | `noChange` | the shortest route to the end `noChange` |
| `not-found` | `notFound` | the shortest route to the end `notFound` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `mark-triage-tracker-down` | `workStopped` | `MarkTriage` sends `trackerDown` back to `Tell` once |
| `confirm-move-corrected` | `leftInTriage` | `ConfirmMove` sends `corrected` back to `ConfirmMove` twice, the second round with the same answers |
| `path-supported` | `readyForAgent` | `Path` sends `supported` back to `Kind` once |
| `verify-shifted` | `readyForAgent` | `Verify` sends `shifted` back to `Recommend` once |
| `verify-refuted` | `readyForAgent` | `Verify` sends `refuted` back to `Recommend` once |
| `verify-tracker-down` | `workStopped` | `Verify` sends `trackerDown` back to `Tell` once |
| `doubt-vague-as-agreed` | `waitingOnReporter` | `Doubt` sends `vagueAsAgreed` back to `Path` once |
| `doubt-vague-against` | `readyForAgent` | `Doubt` sends `vagueAgainst` back to `Recommend` once |
| `judge-clear-enough` | `readyForAgent` | `Judge` sends `clearEnough` back to `Kind` once |
| `judge-too-vague` | `readyForAgent` | `Judge` sends `tooVague` back to `Grill` once |
| `grill-changed` | `readyForAgent` | `Grill` sends `changed` back to `Recommend` once |
| `round-round-answered` | `readyForAgent` | `Round` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `round-state-named` | `readyForAgent` | `Round` sends `stateNamed` back to `Kind` once |
| `round-stopped` | `leftInTriage` | `Round` sends `stopped` back to `Kind` once |
| `close-note-closing-drafted` | `closed` | `CloseNote` sends `closingDrafted` back to `Apply` once |
| `apply-held-back` | `workStopped` | `Apply` sends `heldBack` back to `Tell` once |
| `apply-tracker-down` | `workStopped` | `Apply` sends `trackerDown` back to `Tell` once |
| `landed-other-state` | `workStopped` | `Landed` sends `otherState` back to `Tell` once |
| `lookup-stopped` | `workStopped` | `LookupStopped` sends `lookupStopped` back to `Tell` once |
| `list-waiting-stopped` | `workStopped` | `ListWaitingStopped` sends `listWaitingStopped` back to `Tell` once |
| `read-item-stopped` | `workStopped` | `ReadItemStopped` sends `readItemStopped` back to `Tell` once |
| `mark-triage-stopped` | `workStopped` | `MarkTriageStopped` sends `markTriageStopped` back to `Tell` once |
| `explore-stopped` | `workStopped` | `ExploreStopped` sends `exploreStopped` back to `Tell` once |
| `recommend-stopped` | `workStopped` | `RecommendStopped` sends `recommendStopped` back to `Tell` once |
| `verify-stopped` | `workStopped` | `VerifyStopped` sends `verifyStopped` back to `Tell` once |
| `judge-stopped` | `workStopped` | `JudgeStopped` sends `judgeStopped` back to `Tell` once |
| `grill-stopped` | `workStopped` | `GrillStopped` sends `grillStopped` back to `Tell` once |
| `agent-brief-stopped` | `workStopped` | `AgentBriefStopped` sends `agentBriefStopped` back to `Tell` once |
| `human-brief-stopped` | `workStopped` | `HumanBriefStopped` sends `humanBriefStopped` back to `Tell` once |
| `notes-stopped` | `workStopped` | `NotesStopped` sends `notesStopped` back to `Tell` once |
| `close-note-stopped` | `workStopped` | `CloseNoteStopped` sends `closeNoteStopped` back to `Tell` once |
| `scope-note-stopped` | `workStopped` | `ScopeNoteStopped` sends `scopeNoteStopped` back to `Tell` once |
| `partial-note-stopped` | `workStopped` | `PartialNoteStopped` sends `partialNoteStopped` back to `Tell` once |
| `apply-stopped` | `workStopped` | `ApplyStopped` sends `applyStopped` back to `Tell` once |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `ListWaiting` |
| `lookup-revised` | `answered` | the check sends a malformed answer back once: `Lookup` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `AgentBrief` |
| `judge-revised` | `readyForAgent` | the check sends a malformed answer back once: `Judge` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `human-brief-revised` | `readyForHuman` | the check sends a malformed answer back once: `HumanBrief` |
| `notes-revised` | `waitingOnReporter` | the check sends a malformed answer back once: `Notes` |
| `close-note-revised` | `closed` | the check sends a malformed answer back once: `CloseNote` |
| `partial-note-revised` | `leftInTriage` | the check sends a malformed answer back once: `PartialNote` |
| `interpret-check-failed` | `workStopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `workStopped` | `Interpret` sends `failed` |
| `lookup-tracker-down` | `workStopped` | `Lookup` sends `trackerDown` |
| `lookup-failed` | `workStopped` | `Lookup` sends `failed` |
| `list-waiting-tracker-down` | `workStopped` | `ListWaiting` sends `trackerDown` |
| `list-waiting-failed` | `workStopped` | `ListWaiting` sends `failed` |
| `read-item-failed` | `workStopped` | `ReadItem` sends `failed` |
| `settle-state-unsettled` | `noChange` | `SettleState` sends `noChange` (`unsettled`), declined |
| `mark-triage-failed` | `workStopped` | `MarkTriage` sends `failed` |
| `confirm-move-refused` | `noChange` | `ConfirmMove` sends `noChange` (`refused`) |
| `confirm-move-refused-2` | `noChange` | `ConfirmMove` sends `noChange` (`refused`), declined |
| `explore-failed` | `workStopped` | `Explore` sends `failed` |
| `recommend-failed` | `workStopped` | `Recommend` sends `failed` |
| `direct-undirected` | `noChange` | `Direct` sends `noChange` (`undirected`), declined |
| `confirm-unusual-unusual-left` | `noChange` | `ConfirmUnusual` sends `noChange` (`unusualLeft`), declined |
| `verify-failed` | `workStopped` | `Verify` sends `failed` |
| `judge-failed` | `workStopped` | `Judge` sends `failed` |
| `grill-failed` | `workStopped` | `Grill` sends `failed` |
| `round-run-ended` | `noChange` | `Round` sends `noChange` (`runEnded`) |
| `round-run-ended-2` | `noChange` | `Round` sends `noChange` (`runEnded`), declined |
| `brief-wanted-brief-unanswered` | `noChange` | `BriefWanted` sends `noChange` (`briefUnanswered`), declined |
| `agent-brief-failed` | `workStopped` | `AgentBrief` sends `failed` |
| `human-brief-failed` | `workStopped` | `HumanBrief` sends `failed` |
| `notes-failed` | `workStopped` | `Notes` sends `failed` |
| `close-note-failed` | `workStopped` | `CloseNote` sends `failed` |
| `scope-note-failed` | `workStopped` | `ScopeNote` sends `failed` |
| `partial-note-failed` | `workStopped` | `PartialNote` sends `failed` |
| `apply-failed` | `workStopped` | `Apply` sends `failed` |
| `confirm-move-confirmed-sets` | `leftInTriage` | `ConfirmMove` sets `note` where not `has(answer.note) && trim(answer.note) != ""`, `has(vars.note)` |
| `confirm-move-corrected-sets` | `leftInTriage` | `ConfirmMove` sets `note` where not `has(answer.note) && trim(answer.note) != ""`, `has(vars.note)` |
| `round-stopped-sets-2` | `leftInTriage` | `Round` sets `roundAnswers` where not `has(answer.answers)` |
| `brief-wanted-brief-wished-sets` | `readyForAgent` | `BriefWanted` sets `note` where not `has(answer.comment) && trim(answer.comment) != ""` |
| `brief-wanted-brief-unwanted-sets` | `readyForAgent` | `BriefWanted` sets `note` where not `has(answer.comment) && trim(answer.comment) != ""` |
| `standing-stale-kind-agent-next` | `readyForAgent` | `Standing` sends `stale`, then `Kind` sends `agentNext` |
| `standing-stale-kind-human-next` | `readyForHuman` | `Standing` sends `stale`, then `Kind` sends `humanNext` |
| `standing-stale-kind-reporter-next` | `waitingOnReporter` | `Standing` sends `stale`, then `Kind` sends `reporterNext` |
| `standing-stale-kind-staying` | `leftInTriage` | `Standing` sends `stale`, then `Kind` sends `staying` |
| `standing-under-triage-kind-human-next` | `readyForHuman` | `Standing` sends `underTriage`, then `Kind` sends `humanNext` |
| `transition-unusual-path-unverified` | `readyForAgent` | `Transition` sends `unusual`, then `Path` sends `unverified` |
| `transition-unusual-path-fleshable` | `readyForAgent` | `Transition` sends `unusual`, then `Path` sends `fleshable` |
| `transition-unusual-doubt-vague-as-agreed` | `waitingOnReporter` | `Transition` sends `unusual`, then `Doubt` sends `vagueAsAgreed` |
| `conflict-conflicting-waiting-on-reporter` | `waitingOnReporter` | `Conflict` sends `conflicting`, then the end `waitingOnReporter` |
| `conflict-conflicting-left-in-triage` | `leftInTriage` | `Conflict` sends `conflicting`, then the end `leftInTriage` |
| `transition-unusual-left-in-triage` | `leftInTriage` | `Transition` sends `unusual`, then the end `leftInTriage` |
| `path-fleshable-ready-for-human` | `readyForHuman` | `Path` sends `fleshable`, then the end `readyForHuman` |
| `path-fleshable-waiting-on-reporter` | `waitingOnReporter` | `Path` sends `fleshable`, then the end `waitingOnReporter` |
| `path-supported-closed` | `closed` | `Path` sends `supported`, then the end `closed` |
| `doubt-vague-against-ready-for-human` | `readyForHuman` | `Doubt` sends `vagueAgainst`, then the end `readyForHuman` |
| `doubt-vague-against-waiting-on-reporter` | `waitingOnReporter` | `Doubt` sends `vagueAgainst`, then the end `waitingOnReporter` |
| `doubt-vague-against-left-in-triage` | `leftInTriage` | `Doubt` sends `vagueAgainst`, then the end `leftInTriage` |
| `wish-left-open-ready-for-human` | `readyForHuman` | `Wish` sends `leftOpen`, then the end `readyForHuman` |
| `wish-left-open-waiting-on-reporter` | `waitingOnReporter` | `Wish` sends `leftOpen`, then the end `waitingOnReporter` |
| `direct-directed-arm-1-unverified` | `workStopped` | `Direct` sends `directed` by the arm 1 of its condition: `answer.state != "wontfix"`; there `Path` sends `unverified` |
| `round-state-named-sets-closing` | `closed` | `Round` sets `roundAnswers` where `has(answer.answers)`, `closeReason` where `answer.state == "wontfix"`; there `Kind` sends `closing` |
| `round-state-named-sets-2-staying` | `leftInTriage` | `Round` sets `roundAnswers` where not `has(answer.answers)`, `closeReason` where not `answer.state == "wontfix"`; there `Kind` sends `staying` |
| `as-given` | `readyForAgent` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `round-round-answered-asked-again` | `readyForAgent` | `Round` sends `roundAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank): `Round` (speculative) |

Notes:
- no writer of mode before it is read
- no writer of stateRoles before it is read
- no writer of note before it is read
- path pick-item-picked dropped: not realizable by the generated data (Direct sends reask, not directed)
- path confirm-unusual-unusual-confirmed dropped: not realizable by the generated data (Direct sends reask, not directed)
- path confirm-unusual-direction-reopened dropped: not realizable by the generated data (Direct sends reask, not directed)
- path confirm-unusual-direction-reopened-once dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path read-item-revised dropped: not realizable by the generated data (Direct sends reask, not directed)
- path mark-triage-revised dropped: not realizable by the generated data (Direct sends reask, not directed)
- path read-item-pull-read dropped: not realizable by the generated data (Direct sends reask, not directed)
- path conflict-conflicting dropped: not realizable by the generated data (Direct sends reask, not directed)
- path direct-directed-sets dropped: not realizable by the generated data (Direct sends reask, not directed)
- path direct-directed-sets-2 dropped: not realizable by the generated data (Direct sends reask, not directed)
- path confirm-unusual-unusual-confirmed-sets dropped: not realizable by the generated data (Direct sends reask, not directed)
- path conflict-conflicting-standing-stale dropped: not realizable by the generated data (Direct sends reask, not directed)
- path conflict-conflicting-transition-unusual dropped: not realizable by the generated data (Direct sends reask, not directed)
- path standing-stale-transition-unusual dropped: not realizable by the generated data (MarkTriage sends revise, not marked)
- path transition-unusual-doubt-vague-against dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path conflict-conflicting-ready-for-agent dropped: not realizable by the generated data (Transition sends unusual, not usual)
- path conflict-conflicting-ready-for-human dropped: not realizable by the generated data (Transition sends unusual, not usual)
- path transition-unusual-ready-for-human dropped: not realizable by the generated data (Transition sends usual, not unusual)
- path path-unverified-closed dropped: not realizable by the generated data (Direct sends reask, not directed)
- path path-fleshable-closed dropped: not realizable by the generated data (Path sends supported, not fleshable)
- path doubt-vague-against-closed dropped: not realizable by the generated data (Direct sends reask, not directed)
- path wish-left-open-closed dropped: not realizable by the generated data (Path sends supported, not fleshable)
- path wish-left-open-left-in-triage dropped: not realizable by the generated data (Path sends supported, not fleshable)
- path direct-directed-arm-1-later dropped: not realizable by the generated data (Direct sends reask, not directed)
- path direct-directed-arm-1-later-2 dropped: not realizable by the generated data (Direct sends reask, not directed)
- path direct-directed-arm-1-later-3 dropped: not realizable by the generated data (Direct sends reask, not directed)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | You agreed with the recommendation on #42 (say, bug, ready-for-agent), and then the verification and any grilling were done. Is the final outcome applied straight away, or do you confirm it first? | Don't ask a second time if nothing has changed. The direction given after the recommendation stands, so if verification and any grilling still support that category and state, apply it straight away and report what was posted, labelled or closed. If they point to a different category or state, or cast doubt on the agreed one, present the new recommendation and wait for direction before touching the tracker. Why: the text puts one gate at 'Wait for direction', and a second is only worth having when the basis for the first has changed. | assume | Verify.confirmed and Grill.settled go on to Comment and Apply; Verify.shifted, Verify.refuted, Doubt.vagueAgainst and Grill.changed go back to Direction. |
| `i2` | The bug in #42 does not reproduce from the reporter's steps, or a PR's diff does not do what it claims. Where does the item go? | Report what happened (failed or insufficient detail) and do not apply the previously agreed state. Recommend a next state, then wait for the maintainer. Insufficient detail points to needs-info with specific questions to the reporter or PR author. A clear failure may point to needs-info or wontfix. The maintainer decides, including whether to carry on anyway, and the agent never closes on its own. The text says 'insufficient detail (a strong `needs-info` signal)'; the rest is practice. | fact | Verify.refuted and Doubt.vagueAgainst lead to Recommend (its brief) and Direct; carrying on goes through Path. |
| `i3` | While gathering context, the agent finds that the behavior requested in #42 already exists. Does the item still go through verification and grilling? | No. The text says 'If found, it's an already-implemented `wontfix` (step 5)'. Show where the behaviour lives, recommend wontfix and wait for direction. If the maintainer agrees, skip verification and grilling, comment pointing to the existing code, and close, without writing to `.out-of-scope/`. If they disagree, triage continues as usual. Skipping those steps and the disagreement path are practice. | fact | Path.closesNow, Why.otherClose, CloseNote. |
| `i4` | #42 resembles a request already rejected in `.out-of-scope/`. What happens next? | Surface the earlier rejection alongside the recommendation and let the maintainer decide. If the rejection still stands, go to wontfix without verification or grilling: for an enhancement, record this request in the matching `.out-of-scope/` entry, link to it from a comment, and close. If they want to reconsider, or say it is a different request, triage continues as usual. The text says to 'surface any that resembles this request'; the handling after that is practice. | fact | priorRejection, closeReason rejectedBefore in Direct, Path.closesNow, ScopeNote. |
| `i5` | Verification of #42 is done and the request may still be vague. Who decides whether it is grilled, and who answers the grilling questions? | The agent judges whether grilling is needed, mainly by whether a brief could be written without guessing, and the maintainer can tell it to skip or to grill. The maintainer answers the grilling questions. Anything only the reporter can answer becomes a needs-info question. The text says 'Grill (if needed)' and 'If the request needs fleshing out'; who decides and who answers is practice. | fact | grillWish in Direct; Path, Wish and Judge; Round; Grill.changed. |
| `i6` | Grilling on #42 has gone several rounds. When does it end, and what if you stop before everything is settled? | There is no fixed number of rounds. Grilling ends when no open question would change the brief, or when the maintainer says stop. If they stop early and name no other state, the item is left in needs-triage, with a comment recording what was settled and what is still open. This is practice, consistent with the text's 'Optional comment if there's partial progress'. | fact | Grill.settled, Round.stopped, Round.stateNamed, PartialNote; no loop bound. |
| `i7` | You say "move #42 to ready-for-agent". The agent says which role changes, comment or close it is about to make. Does it wait for your yes, and what if you say no? | Yes, it waits: 'Confirm what you're about to do (role changes, comment, close), then act.' On a no, nothing on the tracker changes and the run ends, unless the maintainer gives a corrected instruction, which is confirmed the same way. The handling of a no is practice. | fact | ConfirmMove: confirmed, corrected (back to itself), refused (noChange). |
| `i8` | You move #42 to ready-for-agent without grilling, and when asked whether to write an agent brief you say no. Is the role still applied? | Yes. The text says 'trust them and apply the role directly', and the brief is only offered: 'ask whether they want to write an agent brief'. A no means the role is applied without a brief. A yes means the brief is written and posted along with the role. | fact | BriefWanted. |
| `i9` | #42 is in needs-info. The reporter replies a week later, or never replies. What moves the item, and when? | Nothing moves between invocations, since the maintainer starts triage. A reply is noticed at the next invocation, where the item appears under '`needs-info` with reporter activity since the last triage notes'. When the maintainer picks it, it goes back to needs-triage and is re-evaluated. With no reply it stays in needs-info until the maintainer decides otherwise (for example, closes it). The timing and no-reply handling are practice. | fact | ListWaiting, Standing.stale, MarkTriage; the run ends at waitingOnReporter. |
| `i10` | You ask what needs your attention, pick #42 from the list, and its outcome is applied. Does the run end there or go back to the list? | The run ends after the picked item's outcome is applied, and the maintainer invokes triage again, or simply asks, for the next one. If nothing is picked, it ends with no change. Why: the text only says 'Let the maintainer pick', and one item per run is the smallest behaviour that serves it. | assume | PickItem.nonePicked ends noChange; Landed ends the run. |
| `cancel-anytime:Triage.ends.noChange` | the source allows noChange at any point, but 1 waiting steps cannot end the run there (Triage/Round): may it happen while they wait, and what happens to the work in progress? | Yes. The maintainer may stop the run while a grilling round is waiting for their reply ("The maintainer can override at any time"). The run then ends with no further change to the tracker: no role change, no comment, no close. Work already done stays: GLOSSARY.md and ADR edits made inline for decisions that have landed are kept, not rolled back. The unanswered round is dropped, and nothing is posted automatically. Tell the maintainer what had been resolved, so they can ask for it to be saved as triage notes if they want it. The text does not say what happens to work in progress; this is the smallest choice consistent with it. | assume | Round.runEnded (chosen, or the form declined) ends at noChange; report gives what established.md holds. |

## Outside systems and their fakes

- issue tracker: The project's issue tracker, reached with its command line tool. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's repository: code, GLOSSARY.md, ADRs and `.out-of-scope/`. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- triage guides: The two reference documents: how to write agent briefs, how the out-of-scope knowledge base works. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `guides`.

## Departures (what the model cannot express)

- "The maintainer can override at any time" is offered at the forms and through a direct move in a new run, not in the middle of an agent's work.: A person can act only where the run waits for them. (source: "The maintainer can override at any time")

## Assumptions and ambiguities

- Missing detail, when the agreed state is already needs-info, does not ask the maintainer again.: The check supports the direction given (answers i1 and i2 read together). (source: "a strong `needs-info` signal")
- A maintainer who directs needs-triage or a new wontfix is not taken through a grilling.: No brief is written for these states. (source: "Grill (if needed).")
- When the tracker refuses, or the item changed meanwhile, the run stops with a note to the maintainer.: The source does not say; the maintainer can run triage again. (source: "(assumed) an outside system can fail")
- A state named when stopping the grilling with wontfix counts as a rejection.: An implemented or already rejected request would have closed before the grilling. (source: "**Rejected (enhancement)**")

## Out of scope

- The skill's own frontmatter (name, no model invocation).: It configures the skill's runtime: here the maintainer starts the run. (source: "disable-model-invocation: true")
- What the setup skill does.: The run only tells the maintainer to run it. (source: "run `/setup-matt-pocock-skills`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triage agent | small | low | `named`, `moveAsked`, `attentionAsked`, `queryAsked`, `unclear` |
| `Triage/Lookup` | triage agent | small | low | `answered`, `trackerDown` |
| `Triage/ListWaiting` | triage agent | small | low | `listed`, `nothingWaiting`, `trackerDown` |
| `Triage/ReadItem` | triage agent | normal | medium | `issueRead`, `pullRead`, `notFound`, `trackerDown` |
| `Triage/MarkTriage` | triage agent | small | low | `marked`, `trackerDown` |
| `Triage/Explore` | triage agent | normal | medium | `explored` |
| `Triage/Recommend` | triage agent | normal | medium | `recommended` |
| `Triage/Verify` | triage agent | normal | medium | `confirmed`, `shifted`, `refuted`, `detailMissing`, `trackerDown` |
| `Triage/Judge` | triage agent | normal | medium | `clearEnough`, `tooVague` |
| `Triage/Grill` | triage agent | normal | medium | `asking`, `settled`, `changed` |
| `Triage/AgentBrief` | triage agent | normal | medium | `briefed` |
| `Triage/HumanBrief` | triage agent | normal | medium | `humanBriefed` |
| `Triage/Notes` | triage agent | normal | medium | `noted` |
| `Triage/CloseNote` | triage agent | normal | medium | `closingDrafted` |
| `Triage/ScopeNote` | triage agent | normal | medium | `scopeDrafted` |
| `Triage/PartialNote` | triage agent | normal | medium | `partialNoted` |
| `Triage/Apply` | triage agent | normal | medium | `applied`, `heldBack`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4351 lines of JSON; 1 process(es), 52 leaves (17 agent), 58 states with composites;
- library: 150 generated files, 36805 lines; 112 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request, trackerConfig)
  Triage_agent-->>Triage: Interpret_rounds, acceptedReport, direction, item, mode, report, stateAsked
  Note over Triage: Item
  Triage->>Triage_agent: ReadItem (item.md, item, repo, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, acceptedReport, category, itemKind, replied, replyFound, report, rolesFound, stateRoles, stopped
  Triage->>role_maintainer: SettleState: asks settleState
  role_maintainer-->>Triage: answers settleState
  Triage->>Triage_agent: MarkTriage (item, itemKind, repo, trackerConfig)
  Triage_agent-->>Triage: MarkTriage_rounds, stateRoles, stopped
  Note over Triage: again: ReadItem —pullRead→ Conflict
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Note over Triage: again: SettleState —stateSettled→ Standing
  Note over Triage: again: MarkTriage —failed→ MarkTriageStopped
  Note over Triage: Attention
  Triage->>Triage_agent: ListWaiting (waiting.md, acceptedReport, repo, trackerConfig)
  Triage_agent-->>Triage: waiting.md, ListWaiting_rounds, acceptedReport, report, stopped, waiting
  Triage->>role_maintainer: PickItem: asks pickItem
  role_maintainer-->>Triage: answers pickItem
  Note over Triage: again: ListWaiting —failed→ ListWaitingStopped
  Triage->>Triage_agent: Lookup (repo, request, trackerConfig)
  Triage_agent-->>Triage: Lookup_rounds, acceptedReport, report, stopped
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Triage->>Triage_agent: Explore (findings.md, item.md, itemKind, repo)
  Triage_agent-->>Triage: findings.md, Explore_rounds, existingAt, grilled, priorRejection, verification
  Note over Triage: Comment
  Triage->>role_maintainer: BriefWanted: asks briefWanted
  role_maintainer-->>Triage: answers briefWanted
  Triage->>Triage_agent: AgentBrief (comment.md, established.md, findings.md, item.md, verification.md, category, changeNote, guides, item, itemKind, note, repo, roundAnswers)
  Triage_agent-->>Triage: comment.md, AgentBrief_rounds
  Triage->>Triage_agent: HumanBrief (comment.md, established.md, findings.md, item.md, verification.md, category, changeNote, guides, item, itemKind, note, repo, roundAnswers)
  Triage_agent-->>Triage: comment.md, HumanBrief_rounds
  Triage->>Triage_agent: Notes (comment.md, established.md, findings.md, item.md, verification.md, category, changeNote, item, itemKind, note, repo, roundAnswers)
  Triage_agent-->>Triage: comment.md, Notes_rounds
  Triage->>Triage_agent: PartialNote (comment.md, established.md, findings.md, item.md, verification.md, category, changeNote, item, itemKind, note, repo, roundAnswers)
  Triage_agent-->>Triage: comment.md, PartialNote_rounds
  Triage->>Triage_agent: ScopeNote (comment.md, established.md, findings.md, item.md, scope-entry.md, verification.md, category, changeNote, closeReason, guides, item, itemKind, note, priorRejection, repo, roundAnswers)
  Triage_agent-->>Triage: comment.md, scope-entry.md, ScopeNote_rounds, scopePath
  Triage->>Triage_agent: CloseNote (comment.md, established.md, findings.md, item.md, verification.md, category, changeNote, closeReason, existingAt, item, itemKind, note, priorRejection, repo, roundAnswers)
  Triage_agent-->>Triage: comment.md, CloseNote_rounds
  Note over Triage: again: BriefWanted —briefWished→ AgentBrief
  Note over Triage: again: AgentBrief —failed→ AgentBriefStopped
  Note over Triage: again: HumanBrief —failed→ HumanBriefStopped
  Note over Triage: again: Notes —failed→ NotesStopped
  Note over Triage: again: PartialNote —failed→ PartialNoteStopped
  Note over Triage: again: ScopeNote —failed→ ScopeNoteStopped
  Note over Triage: again: CloseNote —failed→ CloseNoteStopped
  Note over Triage: Direction
  Triage->>Triage_agent: Recommend (established.md, findings.md, item.md, recommendation.md, verification.md, changeNote, existingAt, itemKind, priorRejection, stateRoles, verification)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, recommended
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: again: ConfirmUnusual —directionReopened→ Direct
  Triage->>Triage_agent: Apply (comment.md, scope-entry.md, category, direction, item, itemKind, repo, scopePath, trackerConfig)
  Triage_agent-->>Triage: Apply_rounds, acceptedReport, appliedState, report, stopped
  Triage->>Triage_agent: Verify (findings.md, item.md, verification.md, category, direction, item, itemKind, note, repo, trackerConfig)
  Triage_agent-->>Triage: verification.md, Verify_rounds, changeNote, stopped, verification
  Note over Triage: Grilling
  Triage->>Triage_agent: Grill (established.md, findings.md, item.md, verification.md, category, direction, item, judgement, note, repo, roundAnswers, roundQuestions)
  Triage_agent-->>Triage: established.md, Grill_rounds, changeNote, grilled, roundQuestions
  Triage->>Triage_agent: Judge (findings.md, item.md, verification.md, category, direction, note)
  Triage_agent-->>Triage: Judge_rounds, judgement
  Triage->>role_maintainer: Round: asks round
  role_maintainer-->>Triage: answers round
  Note over Triage: again: Grill —failed→ GrillStopped
  Note over Triage: again: Judge —tooVague→ Grill
  Note over Triage: again: Judge —failed→ JudgeStopped
  Note over Triage: again: Round —roundAnswered→ Grill
  Note over Triage: again: Interpret —moveAsked→ Item
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: Item —marked→ Explore
  Note over Triage: again: Item —readItemStopped→ Tell
  Note over Triage: again: Item —markTriageStopped→ Tell
  Note over Triage: again: Attention —trackerDown→ Tell
  Note over Triage: again: Attention —picked→ Item
  Note over Triage: again: Attention —listWaitingStopped→ Tell
  Note over Triage: again: Lookup —trackerDown→ Tell
  Note over Triage: again: Lookup —failed→ LookupStopped
  Note over Triage: again: InterpretStopped —interpretStopped→ Tell
  Note over Triage: again: Explore —failed→ ExploreStopped
  Note over Triage: again: LookupStopped —lookupStopped→ Tell
  Note over Triage: again: Comment —briefUnwanted→ Apply
  Note over Triage: again: Comment —briefed→ Apply
  Note over Triage: again: Comment —humanBriefed→ Apply
  Note over Triage: again: Comment —noted→ Apply
  Note over Triage: again: Comment —closingDrafted→ Apply
  Note over Triage: again: Comment —scopeDrafted→ Apply
  Note over Triage: again: Comment —partialNoted→ Apply
  Note over Triage: again: Comment —agentBriefStopped→ Tell
  Note over Triage: again: Comment —humanBriefStopped→ Tell
  Note over Triage: again: Comment —notesStopped→ Tell
  Note over Triage: again: Comment —closeNoteStopped→ Tell
  Note over Triage: again: Comment —scopeNoteStopped→ Tell
  Note over Triage: again: Comment —partialNoteStopped→ Tell
  Note over Triage: again: Direction —unusualConfirmed→ Path
  Note over Triage: again: Direction —recommendStopped→ Tell
  Note over Triage: again: ExploreStopped —exploreStopped→ Tell
  Note over Triage: again: Apply —heldBack→ Tell
  Note over Triage: again: Apply —trackerDown→ Tell
  Note over Triage: again: Apply —failed→ ApplyStopped
  Note over Triage: again: Path —closesNow→ Comment
  Note over Triage: again: Path —supported→ Comment
  Note over Triage: again: Landed —otherState→ Tell
  Note over Triage: again: ApplyStopped —applyStopped→ Tell
  Note over Triage: again: Verify —confirmed→ Path
  Note over Triage: again: Verify —shifted→ Direction
  Note over Triage: again: Verify —refuted→ Direction
  Note over Triage: again: Verify —trackerDown→ Tell
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: Grilling —clearEnough→ Comment
  Note over Triage: again: Grilling —settled→ Comment
  Note over Triage: again: Grilling —changed→ Direction
  Note over Triage: again: Grilling —stateNamed→ Comment
  Note over Triage: again: Grilling —stopped→ Comment
  Note over Triage: again: Grilling —judgeStopped→ Tell
  Note over Triage: again: Grilling —grillStopped→ Tell
  Note over Triage: again: Doubt —vagueAsAgreed→ Path
  Note over Triage: again: Doubt —vagueAgainst→ Direction
  Note over Triage: again: VerifyStopped —verifyStopped→ Tell
```

