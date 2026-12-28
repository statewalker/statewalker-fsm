# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4181 lines) into 127 files (29123 lines). 83 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 158 pairs, 66 covering routes; 33 ms)
cases: ok (48 table leaves, 31078 cases, 67 from cases.json; 3736 ms)
  paths-needed: 26 crossings, 26 covered, 0 no path checks; keep 3 of 84 paths: answer-grilling-answered-asked-again, real-decide-outcome-settled, state-check-fresh-item-wontfix
  branches: 14 decision branches, 14 taken by a path
PASS       answer-grilling-answered-asked-again (readyForAgent)
PASS       answer-grilling-answered (readyForAgent)
PASS       answer-grilling-grilling-left (cancelled)
PASS       apply-check-failed (workStopped)
PASS       apply-failed (workStopped)
PASS       apply-role-check-failed (workStopped)
PASS       apply-role-failed (workStopped)
PASS       apply-role-revised (readyForAgent)
PASS       apply-role-work-stopped (workStopped)
PASS       apply-work-stopped (workStopped)
PASS       cancelled (cancelled)
PASS       choose-comment-human-brief-due-ready-for-human (readyForHuman)
PASS       choose-comment-notes-due-needs-info (needsInfo)
PASS       choose-comment-progress-due-needs-triage (needsTriage)
PASS       confirm-move-brief-asked-sets-2 (readyForAgent)
PASS       confirm-move-brief-asked-sets (readyForAgent)
PASS       confirm-move-brief-left-out-sets-2 (readyForAgent)
PASS       confirm-move-brief-left-out-sets (readyForAgent)
PASS       confirm-move-move-refused (cancelled)
PASS       confirm-unusual-unusual-refused-2 (cancelled)
PASS       confirm-unusual-unusual-refused (cancelled)
PASS       decide-grill-wanted-sets-2 (readyForAgent)
PASS       decide-grill-wanted-sets (readyForAgent)
PASS       decide-outcome-settled (readyForAgent)
PASS       decide-undecided (cancelled)
PASS       direct-check-asked-first-sets-2 (readyForAgent)
PASS       direct-check-asked-first (readyForAgent)
PASS       direct-no-direction (cancelled)
PASS       direct-verify-wanted-sets-2 (readyForAgent)
PASS       draft-agent-brief-check-failed (workStopped)
PASS       draft-agent-brief-failed (workStopped)
PASS       draft-bug-rejection-check-failed (workStopped)
PASS       draft-bug-rejection-failed (workStopped)
PASS       draft-built-check-failed (workStopped)
PASS       draft-built-failed (workStopped)
PASS       draft-human-brief-check-failed (workStopped)
PASS       draft-human-brief-failed (workStopped)
PASS       draft-notes-check-failed (workStopped)
PASS       draft-notes-failed (workStopped)
PASS       draft-progress-check-failed (workStopped)
PASS       draft-progress-failed (workStopped)
PASS       draft-rejection-check-failed (workStopped)
PASS       draft-rejection-failed (workStopped)
PASS       gather-check-failed (workStopped)
PASS       gather-failed (workStopped)
PASS       grill-check-failed (workStopped)
PASS       grill-failed (workStopped)
PASS       grill-revised (readyForAgent)
PASS       grill-shaped (readyForAgent)
PASS       interpret-check-failed (workStopped)
PASS       interpret-failed (workStopped)
PASS       interpret-revised (nothingWaiting)
PASS       item-not-found (itemNotFound)
PASS       list-attention-check-failed (workStopped)
PASS       list-attention-failed (workStopped)
PASS       list-ready-check-failed (workStopped)
PASS       list-ready-failed (workStopped)
PASS       list-ready-nothing-waiting (nothingWaiting)
PASS       list-ready-revised (listed)
PASS       listed (listed)
PASS       mark-needs-triage-check-failed (workStopped)
PASS       mark-needs-triage-failed (workStopped)
PASS       not-understood (notUnderstood)
PASS       nothing-waiting (nothingWaiting)
PASS       read-item-check-failed (workStopped)
PASS       read-item-failed (workStopped)
PASS       ready-for-agent (readyForAgent)
PASS       recommend-check-failed (workStopped)
PASS       recommend-failed (workStopped)
PASS       record-rejection-check-failed (workStopped)
PASS       record-rejection-failed (workStopped)
PASS       settle-conflict-conflict-left (cancelled)
PASS       setup-needed (setupNeeded)
PASS       state-check-conflicting-wontfix (wontfix)
PASS       state-check-fresh-item-wontfix (wontfix)
PASS       state-check-state-kept-transition-unusual (readyForAgent)
PASS       transition-unusual (readyForAgent)
PASS       verify-check-failed (workStopped)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-failed (workStopped)
PASS       verify-insufficient-detail (readyForAgent)
PASS       verify-revised (readyForAgent)
PASS       work-stopped (workStopped)
  unproved  Triage: 12 of 158 pair(s) no path's trace takes, each on a covering route: Locate/ReadItem:prRead, Attention/Pick:picked, Attention/Pick:reask, Locate/SettleConflict:reask, ConfirmMove:reask, ConfirmUnusual:reask, Assess/Direct:evaluationKept, Assess/Direct:reask, DraftProgress:noProgress, DraftBugRejection:bugRejected, DraftRejection:rejectionLinked, Shape/Decide:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Triage/Pick: no generated path sends picked (a path made for it stops: ReadItem sends revise, not issueRead): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/ReadItem: no generated path sends prRead (a path made for it stops: Apply sends revise, not readyForAgent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 4 more: Triage/Direct (no generated path sends evaluationKept); Triage/DraftBugRejection (no generated path sends bugRejected); Triage/DraftRejection (no generated path sends rejectionLinked); Triage/DraftProgress (no generated path sends noProgress)
PHASE   Triage/WriteUp: dissolved into its parent: it shares 3 cell(s) inside while 12 cross it (a composite groups states that share cells)
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/Pick: notPicked → the end cancelled: sent as cancelled
EVENT   Triage/ListReady: readyListed → the end listed: sent as listed
EVENT   Triage/ListReady: noneReady → the end nothingWaiting: sent as nothingWaiting
EVENT   Triage/SettleConflict: conflictLeft → the end cancelled: sent as cancelled
EVENT   Triage/MarkNeedsTriage: notMarked → the end workStopped: sent as workStopped
EVENT   Triage/Direct: noDirection → the end cancelled: sent as cancelled
EVENT   Triage/Decide: undecided → the end cancelled: sent as cancelled
EVENT   Triage/AnswerGrilling: grillingLeft → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmUnusual: unusualRefused → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmMove: moveRefused → the end cancelled: sent as cancelled
EVENT   Triage/Apply: agentReady → the end readyForAgent: sent as readyForAgent
EVENT   Triage/Apply: humanReady → the end readyForHuman: sent as readyForHuman
EVENT   Triage/Apply: infoAsked → the end needsInfo: sent as needsInfo
EVENT   Triage/Apply: closedUnfixed → the end wontfix: sent as wontfix
EVENT   Triage/Apply: evaluationOpen → the end needsTriage: sent as needsTriage
EVENT   Triage/Apply: notApplied → the end workStopped: sent as workStopped
EVENT   Triage/ApplyRole: roleApplied → the end readyForAgent: sent as readyForAgent
EVENT   Triage/ApplyRole: roleNotApplied → the end workStopped: sent as workStopped
EVENT   Triage/InterpretStopped: interpretStopped → the end workStopped: sent as workStopped
EVENT   Triage/ListAttentionStopped: listAttentionStopped → the end workStopped: sent as workStopped
EVENT   Triage/ListReadyStopped: listReadyStopped → the end workStopped: sent as workStopped
EVENT   Triage/ReadItemStopped: readItemStopped → the end workStopped: sent as workStopped
EVENT   Triage/MarkNeedsTriageStopped: markNeedsTriageStopped → the end workStopped: sent as workStopped
EVENT   Triage/GatherStopped: gatherStopped → the end workStopped: sent as workStopped
EVENT   Triage/RecommendStopped: recommendStopped → the end workStopped: sent as workStopped
EVENT   Triage/VerifyStopped: verifyStopped → the end workStopped: sent as workStopped
EVENT   Triage/GrillStopped: grillStopped → the end workStopped: sent as workStopped
EVENT   Triage/RecordRejectionStopped: recordRejectionStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftAgentBriefStopped: draftAgentBriefStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftHumanBriefStopped: draftHumanBriefStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftNotesStopped: draftNotesStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftBuiltStopped: draftBuiltStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftBugRejectionStopped: draftBugRejectionStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftRejectionStopped: draftRejectionStopped → the end workStopped: sent as workStopped
EVENT   Triage/DraftProgressStopped: draftProgressStopped → the end workStopped: sent as workStopped
EVENT   Triage/ApplyStopped: applyStopped → the end workStopped: sent as workStopped
EVENT   Triage/ApplyRoleStopped: applyRoleStopped → the end workStopped: sent as workStopped
```

## Acceptance criteria nothing proves

- `Triage`: No question that earlier triage notes resolved is asked again.
- `Triage`: Each question to the reporter is specific and actionable.
- `Triage/DraftNotes`: Every question is specific and actionable, and everything resolved during grilling is in the notes.
- `Triage/DraftBugRejection`: The explanation is polite.

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | Triage | 7 | 3 | 0 |
| 1 | contracts | 9 | 0 | 0 |
| 2 | Triage | 0 | 1 | 0 |
| 2 | contracts | 0 | 0 | 0 |

Sent to the writer:

- critical `Triage/ReadItem`: Both issueRead and prRead require size(outputs.stateRoles) > 0, while the prompt tells the agent to return stateRoles empty when the item carries no state role. Every never-triaged (unlabeled) item is refused three times and ends in workStopped, so StateCheck's `stateRoles.size() == 0` branch to freshItem can never be reached. The only way past the check is to invent a state role. (it says: "The item carries exactly one category role and one state role, the state the maintainer decided.") Suggested: Drop `size(outputs.stateRoles) > 0` from the conditions of issueRead and prRead, keeping has(outputs.stateRoles).
- critical `Triage/Interpret`: The agent is told to read the label mapping file in the folder repo, but its only tool is read_data, which gives it the path (a start parameter) and not the file. On every run it must either claim setupNeeded although the mapping exists, or make up the label strings; the check only looks at the keys, so invented labels pass and are later used on the tracker. (it says: "The label mapping is missing: the maintainer is told to run /setup-matt-pocock-skills.") Suggested: Add the Read tool to Interpret's agent tools.
- high `Triage/DraftBuilt`: The prompt says to look up in the folder repo where the change lives when context.md does not say, but the agent has only read_data, Read and Write, with nothing to search the code. On a quick override to wontfix as already-implemented, context.md never exists, so the agent has to guess the place; the check only compares the comment with its own whereBuilt, and the guess is posted and the item closed. Suggested: Give DraftBuilt the Grep and Glob tools.
- medium `Triage/ConfirmMove`: For a move to needs-triage the maintainer is shown `Comment: none`. evaluationConfirmed then leads through ChooseComment to DraftProgress, which may write a triage-notes comment, for instance from the guidance, and Apply posts it. A comment is published that the maintainer was told would not be. (it says: "The maintainer confirmed the role changes, the comment and the closing before a quick override was applied.") Suggested: In the message, say for needs-triage that triage notes are posted if there is progress to tell, or route a quick move to needs-triage past DraftProgress.
- medium `Triage/Apply`: Apply is told to stop when the item was closed or given another state label than stateRoles. If a first attempt already changed the tracker but its answer was refused (for example a missing commentUrl) or lost, the next attempt sees its own new label or its own closing as somebody else's change. It can then claim workStopped, reporting failure although the outcome was applied; ApplyRole has the same rule. (it says: "A step could not be done: the maintainer is told which and why.") Suggested: Tell Apply and ApplyRole that targetState's label, and the closing for a wontfix, may come from an earlier attempt of their own: then do only what is missing and read back.
- low `Triage/ConfirmUnusual`: A quick move of an unlabeled item to any state but needs-triage is unusual, and the message joins an empty stateRoles. The maintainer reads `would go from  to wontfix`, with no word on where the item stands. Suggested: Show `unlabeled` when stateRoles is empty, as ConfirmMove does.
- low `Triage/ListAttention`: The oldest-first check compares only place and created in listedItems; it never compares them with the order of the lines in list.md. A list written in another order passes, and the maintainer sees the items in the wrong order although the criterion is recorded as proven by this check. (it says: "The list shows its counts and names every item, the oldest first in each bucket.") Suggested: Also check that, within a bucket, an item's line in list.md comes before the line of every item with a higher place.
- high `Triage`: No criterion says the claim is verified before grilling or before a brief, needs-info notes or a human handover is written. A run that never reproduces the bug or runs the PR's tests, and tells the maintainer nothing about it, meets the contract. (it says: "Before any grilling, check that the claim holds up. For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands. Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal).") Suggested: Add a criterion: when an item was triaged and the direction was neither wontfix nor needs-triage, the maintainer got a verification report before any grilling, saying confirmed with the code path, failed, or insufficient detail, from reproducing the bug or running the PR's checked-out code.
- high `Triage`: The contract promises a recommendation with reasoning, but not the two checks it must rest on nor the codebase summary. A run can recommend building something that already exists or was already rejected, and nobody would notice. (it says: "Run two checks against the codebase: (a) **redundancy**: search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked. If found, it's an already-implemented `wontfix` (step 5). (b) **prior rejection**: read `.out-of-scope/*.md` and surface any that resembles this request.") Suggested: Extend the recommendation criterion: it comes with a brief codebase summary, says whether the request is already implemented and where that was searched, and names any .out-of-scope/ record that resembles the request.
- high `Triage`: What the handover comment must hold is not promised; the outcome only speaks of 'the comment that state asks for'. A ready-for-agent comment that is no durable brief, or a ready-for-human comment without the reason it cannot be delegated, passes. (it says: "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated (judgment calls, external access, design decisions, manual testing).") Suggested: Add a criterion: the ready-for-agent comment is an agent brief as the brief guide asks, and the ready-for-human comment has the same structure and says why the work can't be delegated.
- high `Triage`: No criterion covers the needs-info comment's content. Vague questions, or notes that lose what was settled during grilling, meet the contract, so the reporter may not know what to answer. (it says: "Capture everything resolved during grilling under "established so far" so the work isn't lost. Questions must be specific and actionable, not "please provide more info".") Suggested: Add a criterion for needs-info: the comment follows the triage notes template, lists everything established so far including what grilling resolved, and asks the reporter specific, actionable questions.
- high `Triage`: The attention list criterion names 'each bucket' but never says which buckets there are, nor that needs-info items count only with reporter activity since the last notes. It also omits the external-PR filter and the [PR]/[issue] tags, so a list with wrong buckets or collaborators' PRs passes. (it says: "**`needs-info` with reporter activity since the last triage notes**: needs re-evaluation.") Suggested: Say that the list has three buckets (unlabeled, needs-triage, needs-info with reporter activity since the last triage notes), with a one-line summary per item, and that when PRs are in scope it includes external PRs only and tags each line [PR] or [issue].
- high `Triage`: Grilling appears nowhere in the contract. A run may skip it although the maintainer asked for it, or grill and leave the decisions out of the glossary and ADRs, and still pass. (it says: "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land.") Suggested: Add a criterion: when the maintainer decided on the verification report that the request needs fleshing out, it was grilled in rounds of questions, and the domain terms and decisions settled are in GLOSSARY.md or the ADRs.
- high `Triage`: Only the rejected enhancement has a rule. For an already implemented request the contract asks neither for the place where it lives nor that .out-of-scope/ stays untouched, so a run may file a built feature as rejected. (it says: "**Already implemented**: the change already exists in the codebase. Point to where it lives; do **not** write to `.out-of-scope/` (that KB is for *rejected* requests, not built ones).") Suggested: Add a criterion: when the item was closed as already implemented, the closing comment points to where the change lives and nothing was written to .out-of-scope/.
- high `Triage`: Nothing is promised for an item with earlier triage notes. A run can ignore them, ask the reporter or maintainer resolved questions again, and show no updated picture. (it says: "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions.") Suggested: Add a criterion: when the item had prior triage notes, the maintainer saw an updated picture, including which outstanding questions the reporter answered, before the work went on, and no resolved question was asked again.
- medium `Triage`: The answers settle that needs-triage is put on an unlabeled or replied item at once, before direction, replacing needs-info. No criterion says so, so a run that is cancelled or stopped while awaiting direction can leave the item unlabeled or still in needs-info unnoticed. (it says: "an unlabeled issue normally goes to `needs-triage` first") Suggested: Add a criterion: when triage started on an unlabeled item or a needs-info item whose reporter replied, needs-triage was put on it before the maintainer was asked for direction, replacing needs-info.

Open, each worth an issue:

- high `Triage/SettleConflict`: settled reduces stateRoles to the one role the maintainer chose, but no step takes the other state label off the tracker. MarkNeedsTriage, Apply and ApplyRole are told to change nothing and claim workStopped when the item has another state label than those in stateRoles, so the losing label looks like a change made meanwhile. An item with conflicting roles then ends in workStopped after the maintainer has settled everything, still carrying both labels. (it says: "The item carries exactly one category role and one state role, the state the maintainer decided.") Suggested: Keep the state roles as read from the tracker in a separate variable, and have MarkNeedsTriage, Apply and ApplyRole compare the item with that one instead of the settled stateRoles.
- high `Triage/Apply`: An item in wontfix is normally closed, and the process allows moving it to another state after ConfirmUnusual. Neither ReadItem nor any variable records that it was already closed, and Apply is never told to reopen it, only to stop when it was closed since it was read, while its events for all other states require !itemClosed. The approved move therefore ends in workStopped; ApplyRole does not check for closed at all, so it may end readyForAgent on a closed item. (it says: "The item is in ready-for-agent: an agent can pick it up.") Suggested: Have ReadItem return whether the item is closed, have Apply and ApplyRole compare with that and reopen the item for any state but wontfix, and have ApplyRole check that it is open.
- medium `Triage/ConfirmMove`: The form lets the maintainer change the state, but the message describes the comment and the closing only for the state first read from the request. If they change it, say from ready-for-human to wontfix, they answered a message saying `Close: no` and the run closes the item with another comment, without showing the changed plan again. (it says: "The maintainer confirmed the role changes, the comment and the closing before a quick override was applied.") Suggested: When the state chosen differs from targetState, store it and ask ConfirmMove again with the message for the new state, or list the comment and closing of every state in the message.
- high `Triage/Apply`: The rewritten stop rule still takes the run's own known state for somebody else's change. When the item carried two state labels, SettleConflict cuts stateRoles down to the one that holds, but the tracker keeps both. Apply and ApplyRole are told to change nothing and claim workStopped when the item has another state label than stateRoles, and MarkNeedsTriage has the same rule. They get neither statesFound nor item.md, so the leftover label looks new. Unless that label happens to be the target's, following the prompt ends the run in workStopped after the maintainer settled the conflict and gave direction, and both labels stay on the item. (it says: "The item carries exactly one category role and one state role, the state the maintainer decided.") Suggested: Keep the state roles as read from the tracker (statesFound) in a process variable that SettleConflict does not overwrite, give it to MarkNeedsTriage, Apply and ApplyRole, and have them stop only for a state label that is neither in it nor their own, removing the leftover conflicting ones.

## Findings

- untested `cover:Triage/Pick`: no generated path sends picked (a path made for it stops: ReadItem sends revise, not issueRead): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Triage/ReadItem`: no generated path sends prRead (a path made for it stops: Apply sends revise, not readyForAgent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 4 more: Triage/Direct (no generated path sends evaluationKept); Triage/DraftBugRejection (no generated path sends bugRejected); Triage/DraftRejection (no generated path sends rejectionLinked); Triage/DraftProgress (no generated path sends noProgress)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `listed` | `listed` | the shortest route to the end `listed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `decide-outcome-settled` | `readyForAgent` | `Decide` sends `outcomeSettled` back to `Transition` once |
| `grill-shaped` | `readyForAgent` | `Grill` sends `shaped` back to `Decide` twice, the second round with the same answers |
| `answer-grilling-answered` | `readyForAgent` | `AnswerGrilling` sends `answered` back to `Grill` twice, the second round with the same answers |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `list-ready-revised` | `listed` | the check sends a malformed answer back once: `ListReady` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `DraftAgentBrief` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `apply-role-revised` | `readyForAgent` | the check sends a malformed answer back once: `ApplyRole` |
| `interpret-check-failed` | `workStopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `workStopped` | `Interpret` sends `failed` |
| `list-attention-check-failed` | `workStopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `workStopped` | `ListAttention` sends `failed` |
| `list-ready-nothing-waiting` | `nothingWaiting` | `ListReady` sends `nothingWaiting` |
| `list-ready-check-failed` | `workStopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `workStopped` | `ListReady` sends `failed` |
| `read-item-check-failed` | `workStopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `workStopped` | `ReadItem` sends `failed` |
| `settle-conflict-conflict-left` | `cancelled` | `SettleConflict` sends `cancelled` (`conflictLeft`), declined |
| `mark-needs-triage-check-failed` | `workStopped` | `MarkNeedsTriage` sends `checkFailed` |
| `mark-needs-triage-failed` | `workStopped` | `MarkNeedsTriage` sends `failed` |
| `gather-check-failed` | `workStopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `workStopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `workStopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `workStopped` | `Recommend` sends `failed` |
| `direct-check-asked-first` | `readyForAgent` | `Direct` sends `checkAskedFirst` |
| `direct-no-direction` | `cancelled` | `Direct` sends `cancelled` (`noDirection`), declined |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-insufficient-detail` | `readyForAgent` | `Verify` sends `insufficientDetail` |
| `verify-check-failed` | `workStopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `workStopped` | `Verify` sends `failed` |
| `decide-undecided` | `cancelled` | `Decide` sends `cancelled` (`undecided`), declined |
| `grill-check-failed` | `workStopped` | `Grill` sends `checkFailed` |
| `grill-failed` | `workStopped` | `Grill` sends `failed` |
| `answer-grilling-grilling-left` | `cancelled` | `AnswerGrilling` sends `cancelled` (`grillingLeft`), declined |
| `transition-unusual` | `readyForAgent` | `Transition` sends `unusual` |
| `confirm-unusual-unusual-refused` | `cancelled` | `ConfirmUnusual` sends `cancelled` (`unusualRefused`) |
| `confirm-unusual-unusual-refused-2` | `cancelled` | `ConfirmUnusual` sends `cancelled` (`unusualRefused`), declined |
| `confirm-move-move-refused` | `cancelled` | `ConfirmMove` sends `cancelled` (`moveRefused`), declined |
| `record-rejection-check-failed` | `workStopped` | `RecordRejection` sends `checkFailed` |
| `record-rejection-failed` | `workStopped` | `RecordRejection` sends `failed` |
| `draft-agent-brief-check-failed` | `workStopped` | `DraftAgentBrief` sends `checkFailed` |
| `draft-agent-brief-failed` | `workStopped` | `DraftAgentBrief` sends `failed` |
| `draft-human-brief-check-failed` | `workStopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `workStopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `workStopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `workStopped` | `DraftNotes` sends `failed` |
| `draft-built-check-failed` | `workStopped` | `DraftBuilt` sends `checkFailed` |
| `draft-built-failed` | `workStopped` | `DraftBuilt` sends `failed` |
| `draft-bug-rejection-check-failed` | `workStopped` | `DraftBugRejection` sends `checkFailed` |
| `draft-bug-rejection-failed` | `workStopped` | `DraftBugRejection` sends `failed` |
| `draft-rejection-check-failed` | `workStopped` | `DraftRejection` sends `checkFailed` |
| `draft-rejection-failed` | `workStopped` | `DraftRejection` sends `failed` |
| `draft-progress-check-failed` | `workStopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `workStopped` | `DraftProgress` sends `failed` |
| `apply-work-stopped` | `workStopped` | `Apply` sends `workStopped` |
| `apply-check-failed` | `workStopped` | `Apply` sends `checkFailed` |
| `apply-failed` | `workStopped` | `Apply` sends `failed` |
| `apply-role-work-stopped` | `workStopped` | `ApplyRole` sends `workStopped` |
| `apply-role-check-failed` | `workStopped` | `ApplyRole` sends `checkFailed` |
| `apply-role-failed` | `workStopped` | `ApplyRole` sends `failed` |
| `direct-verify-wanted-sets-2` | `readyForAgent` | `Direct` sets `guidance` where not `has(answer.guidance)` |
| `direct-check-asked-first-sets-2` | `readyForAgent` | `Direct` sets `wontfixReason` where not `answer.state == "wontfix"`, `guidance` where not `has(answer.guidance)` |
| `decide-grill-wanted-sets` | `readyForAgent` | `Decide` sets `guidance` where `has(answer.guidance)` |
| `decide-grill-wanted-sets-2` | `readyForAgent` | `Decide` sets `guidance` where not `has(answer.guidance)` |
| `confirm-move-brief-asked-sets` | `readyForAgent` | `ConfirmMove` sets `guidance` where `has(answer.guidance)` |
| `confirm-move-brief-asked-sets-2` | `readyForAgent` | `ConfirmMove` sets `guidance` where not `has(answer.guidance)` |
| `confirm-move-brief-left-out-sets` | `readyForAgent` | `ConfirmMove` sets `guidance` where `has(answer.guidance)` |
| `confirm-move-brief-left-out-sets-2` | `readyForAgent` | `ConfirmMove` sets `guidance` where not `has(answer.guidance)` |
| `state-check-state-kept-transition-unusual` | `readyForAgent` | `StateCheck` sends `stateKept`, then `Transition` sends `unusual` |
| `state-check-conflicting-wontfix` | `wontfix` | `StateCheck` sends `conflicting`, then the end `wontfix` |
| `state-check-fresh-item-wontfix` | `wontfix` | `StateCheck` sends `freshItem`, then the end `wontfix` |
| `choose-comment-human-brief-due-ready-for-human` | `readyForHuman` | `ChooseComment` sends `humanBriefDue`, then the end `readyForHuman` |
| `choose-comment-notes-due-needs-info` | `needsInfo` | `ChooseComment` sends `notesDue`, then the end `needsInfo` |
| `choose-comment-progress-due-needs-triage` | `needsTriage` | `ChooseComment` sends `progressDue`, then the end `needsTriage` |
| `answer-grilling-answered-asked-again` | `readyForAgent` | `AnswerGrilling` sends `answered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank): `AnswerGrilling` (speculative) |

Notes:
- no writer of stateRoles before it is read
- path ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path wontfix dropped: not realizable by the generated data (Apply sends revise, not wontfix)
- path needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path pick-picked dropped: not realizable by the generated data (ReadItem sends revise, not issueRead)
- path settle-conflict-settled dropped: not realizable by the generated data (StateCheck sends stateKept, not conflicting)
- path settle-conflict-settled-once dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path direct-evaluation-kept dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-rejection-rejection-linked dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path read-item-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path mark-needs-triage-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path record-rejection-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-human-brief-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-notes-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-bug-rejection-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-progress-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path read-item-pr-read dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path decide-outcome-settled-2 dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-progress-no-progress dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path state-check-conflicting-transition-unusual dropped: not realizable by the generated data (StateCheck sends stateKept, not freshItem)
- path state-check-conflicting-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path state-check-conflicting-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path state-check-conflicting-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path state-check-fresh-item-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path state-check-fresh-item-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path state-check-fresh-item-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path transition-unusual-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path transition-unusual-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path transition-unusual-wontfix dropped: not realizable by the generated data (Apply sends revise, not wontfix)
- path transition-unusual-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path choose-comment-human-brief-due-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path choose-comment-human-brief-due-wontfix dropped: not realizable by the generated data (Apply sends revise, not wontfix)
- path choose-comment-human-brief-due-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path choose-comment-notes-due-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path choose-comment-notes-due-wontfix dropped: not realizable by the generated data (Apply sends revise, not wontfix)
- path choose-comment-notes-due-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path choose-comment-progress-due-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path choose-comment-progress-due-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path choose-comment-progress-due-wontfix dropped: not realizable by the generated data (Apply sends revise, not wontfix)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `whoDecidesGrilling` | Who decides that a request needs fleshing out, so that it is grilled? | The maintainer, on the verification report. Triage runs at the maintainer's direction ("Wait for direction") and grilling takes their time in rounds of questions, so the agent may recommend it but the maintainer decides. | assume | Verify may recommend grilling in verification.md; the maintainer decides in Decide (grillWanted) |
| `end-merges:Triage.ends.workStopped` | 3 different results all end Triage as workStopped ("A step could not be done: the maintainer is told which and why."): notMarked (MarkNeedsTriage), notApplied (Apply), roleNotApplied (ApplyRole). Does whoever started it do something else after some of them, so that they need ends of their own? | No separate ends are needed. The text names no follow-up that differs between these failures, so one workStopped end that tells the maintainer which step failed and why is enough. | assume | The one end workStopped, whose output stopped says which step failed and why |
| `markAtStart` | When triage starts on an unlabeled item, or on a needs-info item whose reporter replied, is needs-triage put on it at once, before the maintainer gives direction? | Yes, at once. The text says "an unlabeled issue normally goes to `needs-triage` first" and "`needs-info` returns to `needs-triage` once the reporter replies". On a replied item, needs-triage replaces needs-info, so there is still only one state role. | fact | StateCheck.freshItem leads to MarkNeedsTriage before Assess; its check holds needs-triage as the only state label |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may stop while the run waits at the pick, and it ends as cancelled. This is practice, not text ("override at any time" is about state changes). There is no work in progress to undo, because showing the list changes nothing on the tracker. | assume | Pick.notPicked leads to cancelled |
| `skipVerification` | Is the claim verified when the maintainer's direction is wontfix or needs-triage? | No, the outcome is applied directly. Verification serves grilling and the agent brief ("A confirmed verification makes a much stronger agent brief"), and neither follows a wontfix or needs-triage direction. A maintainer who wants the claim checked first can ask for that. | assume | Direct.closingDirected and Direct.evaluationKept go to Transition; Direct.checkAskedFirst has the claim verified first when the maintainer asks |
| `overrideComment` | Does a quick override to ready-for-human, needs-info or wontfix also write the comment that state asks for? | Yes, the maintainer confirms it with the move: "Confirm what you're about to do (role changes, comment, close), then act." The comment is the one step 5 asks for in that state, with the disclaimer, and a rejected enhancement also gets its .out-of-scope/ entry. Grilling is skipped. For ready-for-agent, ask whether they want a brief. | fact | ConfirmMove, then Transition and ChooseComment to the comment of the state (RecordRejection for a rejected enhancement); briefAsked and briefLeftOut for ready-for-agent |
| `prOutOfScope` | What happens when the maintainer names a pull request in a repository that does not treat pull requests as a request surface? | The run ends, saying triage does not cover it. The text covers PRs only "If this repo treats external pull requests as a request surface", and "an explicitly named PR is always triaged regardless of author" waives only the author filter, not that condition. | assume | ReadItem.itemNotFound leads to the end itemNotFound, with the reason in stopped |

## Outside systems and their fakes

- tracker: The project's issue tracker, reached with its command line (gh), and the repository it belongs to. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The tracker is reached with the gh command line: The source leaves the tracker to its config; the steps read trackerConfig, and the tests stand in for gh. (source: "see the issue-tracker config")
- The maintainer overrides at any time by the state chosen in any of the forms, or by a new run asking for a move: Every form deciding on the item offers all five states, whatever was recommended. (source: "The maintainer can override at any time")
- For an enhancement issue, verification confirms what the issue says of today's behaviour: The source says how to verify a bug and a pull request only. (source: "check that the claim holds up")
- An unusual transition is any the state machine sentence does not name, except staying in the same state: The source gives the usual transitions and no list of the unusual ones. (source: "flag transitions that look unusual")

## Out of scope

- The skill's front matter (name, description, disable-model-invocation): It configures the source's own runtime, not the triage. (source: "disable-model-invocation: true")
- The reporter's reply itself: It comes on the tracker after the run has ended in needs-info; the next run finds it (reporterReplied) and returns the item to needs-triage. (source: "`needs-info` returns to `needs-triage` once the reporter replies")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `moveAsked`, `attentionAsked`, `readyAsked`, `mappingMissing`, `notUnderstood` |
| `Triage/ListAttention` | triager | normal | medium | `attentionListed`, `nothingWaiting` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `noneReady` |
| `Triage/ReadItem` | triager | small | low | `issueRead`, `prRead`, `itemNotFound` |
| `Triage/MarkNeedsTriage` | triager | small | low | `marked`, `notMarked` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | big | high | `confirmed`, `claimFailed`, `insufficientDetail` |
| `Triage/Grill` | triager | big | high | `questionsOpen`, `shaped` |
| `Triage/RecordRejection` | triager | normal | medium | `recorded` |
| `Triage/DraftAgentBrief` | triager | normal | medium | `agentBriefDrafted` |
| `Triage/DraftHumanBrief` | triager | normal | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftBuilt` | triager | normal | medium | `builtPointed` |
| `Triage/DraftBugRejection` | triager | normal | medium | `bugRejected` |
| `Triage/DraftRejection` | triager | normal | medium | `rejectionLinked` |
| `Triage/DraftProgress` | triager | small | low | `progressDrafted`, `noProgress` |
| `Triage/Apply` | triager | normal | medium | `agentReady`, `humanReady`, `infoAsked`, `closedUnfixed`, `evaluationOpen`, `notApplied` |
| `Triage/ApplyRole` | triager | small | low | `roleApplied`, `roleNotApplied` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4181 lines of JSON; 1 process(es), 48 leaves (19 agent), 53 states with composites;
- library: 127 generated files, 29123 lines; 83 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (labelMapping, repo, request)
  Triage_agent-->>Triage: Interpret_rounds, itemNumber, labelMap, mode, stopped, targetState
  Note over Triage: Locate
  Triage->>Triage_agent: ReadItem (item.md, itemNumber, labelMap, repo, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, author, itemKind, numberRead, reporterReplied, stateRoles, statesFound, stopped
  Triage->>role_maintainer: SettleConflict: asks settleConflict
  role_maintainer-->>Triage: answers settleConflict
  Note over Triage: again: ReadItem —prRead→ StateCheck
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Note over Triage: again: SettleConflict —settled→ StateCheck
  Note over Triage: Attention
  Triage->>Triage_agent: ListAttention (list.md, labelMap, repo, trackerConfig)
  Triage_agent-->>Triage: list.md, ListAttention_rounds, listedItems
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: ListAttention —failed→ ListAttentionStopped
  Triage->>Triage_agent: ListReady (list.md, labelMap, repo, trackerConfig)
  Triage_agent-->>Triage: list.md, ListReady_rounds
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Triage->>Triage_agent: MarkNeedsTriage (itemKind, itemNumber, labelMap, repo, stateRoles, trackerConfig)
  Triage_agent-->>Triage: MarkNeedsTriage_rounds, labelsNow, stateRoles, stopped
  Note over Triage: Assess
  Triage->>Triage_agent: Gather (context.md, item.md, itemKind, repo)
  Triage_agent-->>Triage: context.md, Gather_rounds, alreadyImplemented
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, alreadyImplemented, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Gather —failed→ GatherStopped
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: Shape
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, guidance, itemKind, itemNumber, repo)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath
  Triage->>role_maintainer: Decide: asks decide
  role_maintainer-->>Triage: answers decide
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, grillLog, guidance, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, grillQuestions
  Triage->>role_maintainer: AnswerGrilling: asks answerGrilling
  role_maintainer-->>Triage: answers answerGrilling
  Note over Triage: again: Verify —claimFailed→ Decide
  Note over Triage: again: Verify —insufficientDetail→ Decide
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: Grill —shaped→ Decide
  Note over Triage: again: Grill —failed→ GrillStopped
  Note over Triage: again: AnswerGrilling —answered→ Grill
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: DraftAgentBrief (comment.md, context.md, grilling.md, item.md, verification.md, briefGuide, category, guidance, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftAgentBrief_rounds
  Triage->>Triage_agent: ApplyRole (category, itemKind, itemNumber, labelMap, repo, stateRoles, targetState, trackerConfig)
  Triage_agent-->>Triage: ApplyRole_rounds, commentUrl, labelsNow, stopped
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, briefGuide, category, guidance, itemKind, repo)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, author, guidance)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, guidance)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>Triage_agent: DraftBuilt (comment.md, context.md, grilling.md, item.md, verification.md, guidance, repo)
  Triage_agent-->>Triage: comment.md, DraftBuilt_rounds, whereBuilt
  Triage->>Triage_agent: RecordRejection (context.md, item.md, guidance, itemNumber, outOfScopeGuide, repo)
  Triage_agent-->>Triage: RecordRejection_rounds, kbPath
  Triage->>Triage_agent: DraftBugRejection (comment.md, context.md, grilling.md, item.md, verification.md, guidance, repo)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds
  Triage->>Triage_agent: Apply (comment.md, category, itemKind, itemNumber, labelMap, repo, stateRoles, targetState, trackerConfig)
  Triage_agent-->>Triage: Apply_rounds, commentUrl, itemClosed, labelsNow, stopped
  Triage->>Triage_agent: DraftRejection (comment.md, context.md, grilling.md, item.md, verification.md, guidance, kbPath, repo)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds
  Note over Triage: again: Interpret —moveAsked→ Locate
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: Attention —picked→ Locate
  Note over Triage: again: ListReady —failed→ ListReadyStopped
  Note over Triage: again: ConfirmMove —briefLeftOut→ Transition
  Note over Triage: again: ConfirmMove —closeConfirmed→ Transition
  Note over Triage: again: ConfirmMove —moveConfirmed→ Transition
  Note over Triage: again: ConfirmMove —evaluationConfirmed→ Transition
  Note over Triage: again: MarkNeedsTriage —marked→ Assess
  Note over Triage: again: MarkNeedsTriage —failed→ MarkNeedsTriageStopped
  Note over Triage: again: Assess —checkAskedFirst→ Shape
  Note over Triage: again: Assess —closingDirected→ Transition
  Note over Triage: again: Assess —evaluationKept→ Transition
  Note over Triage: again: Shape —outcomeSettled→ Transition
  Note over Triage: again: ConfirmUnusual —unusualApproved→ ChooseComment
  Note over Triage: again: DraftAgentBrief —failed→ DraftAgentBriefStopped
  Note over Triage: again: ApplyRole —failed→ ApplyRoleStopped
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ Apply
  Note over Triage: again: DraftHumanBrief —failed→ DraftHumanBriefStopped
  Note over Triage: again: DraftNotes —notesDrafted→ Apply
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: DraftProgress —progressDrafted→ Apply
  Note over Triage: again: DraftProgress —noProgress→ Apply
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: DraftBuilt —builtPointed→ Apply
  Note over Triage: again: DraftBuilt —failed→ DraftBuiltStopped
  Note over Triage: again: RecordRejection —failed→ RecordRejectionStopped
  Note over Triage: again: DraftBugRejection —bugRejected→ Apply
  Note over Triage: again: DraftBugRejection —failed→ DraftBugRejectionStopped
  Note over Triage: again: Apply —failed→ ApplyStopped
  Note over Triage: again: DraftRejection —rejectionLinked→ Apply
  Note over Triage: again: DraftRejection —failed→ DraftRejectionStopped
```

