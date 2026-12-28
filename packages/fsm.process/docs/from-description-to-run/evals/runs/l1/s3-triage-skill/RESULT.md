# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4502 lines) into 114 files (26448 lines). 73 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Triage/process.fsm.json: Gather.gathered "The triager gathered the context and found no existing implementation." joins two facts ("and found"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Direct.closeDirected "The maintainer directed the item to wontfix and said why." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Settle.closeChosen "The maintainer settled on wontfix and said why." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Triage 168 pairs, 74 covering routes; 39 ms)
cases: ok (53 table leaves, 36450 cases, 81 from cases.json; 4808 ms)
  warning   NO CASE Triage/DraftClosing: enhancementRejectionDrafted: no case makes its rule hold (when outputs.event == "enhancementRejectionDrafted" && "comment.md" in files && files["comment.md"] != "" && "kbEntry.md" in ); it reads files["comment.md"], files["kbEntry.md"], outputs.kbFile, vars.wontfixWhy, vars.category together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/Interpret: no output of its agent takes itemNamed (schema-minimal, its stand-in rows, built from its rule))
  warning   NO CASE Triage/Close: closedOutOfScope: no case makes its rule hold (when outputs.event == "closedOutOfScope" && has(outputs.appliedRoles) && size(outputs.appliedRoles) > 0 && has(outputs.commen); it reads outputs.appliedRoles, outputs.commentUrl, vars.category, outputs.closed, files["comment.md"], vars.kbPath, outputs.kbWritten together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/Interpret: no output of its agent takes itemNamed (schema-minimal, its stand-in rows, built from its rule))
  unreached Triage/DraftClosing: rule 3 (enhancementRejectionDrafted) never holds in 3198 cases
  unreached Triage/Close: rule 2 (closedOutOfScope) never holds in 3595 cases
  paths-needed: 27 crossings, 27 covered, 0 no path checks; keep 4 of 74 paths: answer-round-grilling-left, ask-move-move-detailed-arm-1-move-to-human, move-comment-move-to-info-needs-info, real-settle-outcome-chosen
  branches: 24 decision branches, 18 taken by a path
  BRANCH      Triage/Outcome:humanBriefDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Triage/Outcome:notesDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Triage/Outcome:progressDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Triage/WhyClosed:bugRejectionDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Triage/WhyClosed:enhancementRejectionDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
  BRANCH      Triage/ClosePosting:closeConfirmationDue: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)
PASS       answer-round-grilling-left (cancelled)
PASS       answer-round-round-answered-asked-again (readyForAgent)
PASS       answer-round-round-answered (readyForAgent)
PASS       apply-check-failed (stopped)
PASS       apply-failed (stopped)
PASS       apply-held-back (stopped)
PASS       apply-tracker-down (stopped)
PASS       ask-move-move-detailed-arm-1-move-to-human (cancelled)
PASS       ask-move-move-detailed-sets-2 (readyForAgent)
PASS       ask-move-move-detailed-sets (readyForAgent)
PASS       ask-move-move-dropped (cancelled)
PASS       attention-shown (attentionShown)
PASS       cancelled (cancelled)
PASS       confirm-move-move-refused-2 (cancelled)
PASS       confirm-move-move-refused (cancelled)
PASS       conflict-conflicting-unusual (cancelled)
PASS       direct-no-direction (cancelled)
PASS       direct-verify-directed-sets-2 (readyForAgent)
PASS       draft-brief-check-failed (stopped)
PASS       draft-brief-failed (stopped)
PASS       draft-human-brief-check-failed (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       gather-check-failed (stopped)
PASS       gather-failed (stopped)
PASS       grill-check-failed (stopped)
PASS       grill-failed (stopped)
PASS       grill-revised (readyForAgent)
PASS       grill-shaped (readyForAgent)
PASS       interpret-check-failed (stopped)
PASS       interpret-failed (stopped)
PASS       interpret-revised (readyShown)
PASS       item-not-found (itemNotFound)
PASS       list-attention-check-failed (stopped)
PASS       list-attention-failed (stopped)
PASS       list-attention-revised (attentionShown)
PASS       list-attention-stopped (stopped)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-nothing-waiting (nothingWaiting)
PASS       list-ready-stopped (stopped)
PASS       lookup-check-failed (stopped)
PASS       lookup-failed (stopped)
PASS       move-check-move-unusual (readyForAgent)
PASS       move-comment-move-to-human-ready-for-human (readyForHuman)
PASS       move-comment-move-to-info-needs-info (needsInfo)
PASS       move-comment-move-to-triage-needs-triage (needsTriage)
PASS       not-understood (notUnderstood)
PASS       nothing-waiting (nothingWaiting)
PASS       outcome-closing-due (wontfix)
PASS       posting-confirmation-due (readyForAgent)
PASS       ready-for-agent (readyForAgent)
PASS       ready-shown (readyShown)
PASS       recommend-check-failed (stopped)
PASS       recommend-failed (stopped)
PASS       report-implemented-check-failed (stopped)
PASS       report-implemented-failed (stopped)
PASS       resolve-conflict-conflict-left (cancelled)
PASS       settle-grill-asked-sets-2 (readyForAgent)
PASS       settle-grill-asked-sets (readyForAgent)
PASS       settle-outcome-chosen (readyForAgent)
PASS       settle-outcome-left (cancelled)
PASS       setup-needed (setupNeeded)
PASS       stopped (stopped)
PASS       transition-check-unusual-outcome-closing-due (wontfix)
PASS       verify-check-failed (stopped)
PASS       verify-claim-failed (readyForAgent)
PASS       verify-detail-missing (readyForAgent)
PASS       verify-failed (stopped)
PASS       verify-revised (readyForAgent)
  unproved  Triage: 36 of 168 pair(s) no path's trace takes, each on a covering route: ItemState/Lookup:prFound, Attention/Pick:picked, Attention/Pick:reask, ItemState/ResolveConflict:reask, QuickMove/AskMove:closeDetailed, QuickMove/AskMove:reask, Assessment/ReportImplemented:wontfixRecommended, WhyClosed:bugRejectionDue, WhyClosed:enhancementRejectionDue, Assessment/Direct:reask, DraftProgress:noProgress, ConfirmMove:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Triage/Pick: no generated path sends picked (a path made for it stops: Pick sends reask, not picked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Lookup: no generated path sends prFound (a path made for it stops: Apply sends revise, not readyForAgent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: Triage/ReportImplemented (no generated path sends wontfixRecommended); Triage/DraftProgress (no generated path sends noProgress)
COVER   Triage/AskMove: no generated path sends closeDetailed (a path made for it stops: AskMove sends reask, not closeDetailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 8 more: Triage/WhyClosed (no generated path sends bugRejectionDue, enhancementRejectionDue); Triage/DraftClosing (no generated path sends bugRejectionDrafted, enhancementRejectionDrafted); Triage/ClosePosting (no generated path sends closeConfirmationDue); Triage/ConfirmClose (no generated path sends closeConfirmed, cancelled); Triage/Close (no generated path sends closedOutOfScope, heldBack, trackerDown); Triage/DraftClosingStopped (no generated path sends stopped); Triage/CloseStopped (no generated path sends stopped); Triage/EndStopped (no generated path sends stopped)
COVER   Triage/Settle: no generated path sends closeChosen (a path made for it stops: Settle sends outcomeChosen, not closeChosen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
COVER   Triage/Outcome: no generated path sends humanBriefDue, notesDue, progressDue (humanBriefDue, notesDue: a path made for it stops: Direct sends verifyDirected, not closeDirected; progressDue: a path made for it stops: Pick sends reask, not picked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
PHASE   Triage/Closing: dissolved into its parent: it shares 6 cell(s) inside while 13 cross it (a composite groups states that share cells)
EVENT   Triage/Interpret: mappingMissing → the end setupNeeded: sent as setupNeeded
EVENT   Triage/ListAttention: trackerDown → the end stopped: sent as stopped
EVENT   Triage/Pick: listEnough → the end attentionShown: sent as attentionShown
EVENT   Triage/Pick: pickStopped → the end cancelled: sent as cancelled
EVENT   Triage/ListReady: readyListed → the end readyShown: sent as readyShown
EVENT   Triage/ListReady: trackerDown → the end stopped: sent as stopped
EVENT   Triage/Lookup: trackerDown → the end stopped: sent as stopped
EVENT   Triage/ResolveConflict: conflictLeft → the end cancelled: sent as cancelled
EVENT   Triage/AskMove: moveDropped → the end cancelled: sent as cancelled
EVENT   Triage/Direct: noDirection → the end cancelled: sent as cancelled
EVENT   Triage/Settle: outcomeLeft → the end cancelled: sent as cancelled
EVENT   Triage/AnswerRound: grillingLeft → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmUnusual: unusualRefused → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmClose: closeRefused → the end cancelled: sent as cancelled
EVENT   Triage/ConfirmMove: moveRefused → the end cancelled: sent as cancelled
EVENT   Triage/InterpretStopped: interpretStopped → the end stopped: sent as stopped
EVENT   Triage/ListAttentionStopped: listAttentionStopped → the end stopped: sent as stopped
EVENT   Triage/ListReadyStopped: listReadyStopped → the end stopped: sent as stopped
EVENT   Triage/LookupStopped: lookupStopped → the end stopped: sent as stopped
EVENT   Triage/GatherStopped: gatherStopped → the end stopped: sent as stopped
EVENT   Triage/RecommendStopped: recommendStopped → the end stopped: sent as stopped
EVENT   Triage/ReportImplementedStopped: reportImplementedStopped → the end stopped: sent as stopped
EVENT   Triage/VerifyStopped: verifyStopped → the end stopped: sent as stopped
EVENT   Triage/GrillStopped: grillStopped → the end stopped: sent as stopped
EVENT   Triage/DraftBriefStopped: draftBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftHumanBriefStopped: draftHumanBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftNotesStopped: draftNotesStopped → the end stopped: sent as stopped
EVENT   Triage/DraftClosingStopped: draftClosingStopped → the end stopped: sent as stopped
EVENT   Triage/CloseStopped: closeStopped → the end stopped: sent as stopped
EVENT   Triage/DraftProgressStopped: draftProgressStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyStopped: applyStopped → the end stopped: sent as stopped
```

## Acceptance criteria nothing proves

- `Triage`: No question resolved in prior notes was asked again.
- `Triage`: The questions to the reporter are specific and actionable.
- `Triage`: Each bucket is oldest first and, when the tracker config puts PRs in scope, includes the external PRs that belong in it and no other PRs.
- `Triage/ListAttention`: Each bucket is ordered oldest first.
- `Triage/Verify`: What was tried was really run.
- `Triage/DraftBrief`: The brief follows AGENT-BRIEF.md.
- `Triage/DraftHumanBrief`: The brief follows AGENT-BRIEF.md.
- `Triage/DraftNotes`: Every question is specific and actionable.

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | Triage | 5 | 3 | 0 |
| 1 | contracts | 10 | 0 | 0 |
| 2 | Triage | 0 | 0 | 0 |
| 2 | contracts | 2 | 0 | 0 |

Sent to the writer:

- critical `Triage/Lookup`: issueFound and prFound both require size(outputs.currentStates) > 0, while the prompt tells the triager to return an empty list when the item has no state role. Every never-triaged item, including any picked from the Unlabeled bucket, is refused three times and the run ends stopped at LookupStopped. The size() == 0 branches in MoveCheck, TransitionCheck, AskMove and ConfirmMove can never be reached. (it says: "The named item carries one category role and one state role with what that state asks for") Suggested: Drop `size(outputs.currentStates) > 0` from the conditions of issueFound and prFound, keeping has(outputs.currentStates).
- medium `Triage/Apply`: On a revise round after Apply has already set labels, posted or closed, the prompt's first instruction still says to change nothing when the item is closed or its state labels differ from those read. The triager's own changes trigger this, so it can return heldBack, whose meaning is that it changed nothing and whose notice has no check for Done/Not done. The run then ends stopped with a notice that hides the comment, labels or closing already applied. (it says: "What the maintainer is told when the run gives no result: why, what was done and what was not.") Suggested: Tell Apply that on a return visit its own earlier changes do not count as the item having changed: it finishes what is missing, and heldBack is only for changes made by somebody else before it did anything.
- medium `Triage/Settle`: Every answered event at Settle sets direction to the new form's value, or to empty when it was left blank, and the form neither shows nor defaults to the direction given at Direct. A maintainer who said at Direct what the brief or notes should say and leaves the field blank at Settle loses it silently. DraftBrief, DraftNotes, DraftClosing and DraftProgress then write the comment without it, and on a full triage it is posted without being shown again. Suggested: Keep vars.direction when the Settle form gives none and append the new text when it does, or default the field to vars.direction.
- medium `Triage/Verify`: For a PR the prompt says to check it out and run its tests, but Verify is given neither itemNumber nor repo, and item.md's required sections do not include the number. The triager must guess which PR to check out or work around it from the diff text, so the verification may be of the wrong code or come back as insufficient detail. Suggested: Add itemNumber and repo to the inputs of Verify (and itemNumber to the inputs Shaping passes on), and tell it to check out that PR of that repository.
- medium `Triage/DraftBrief`: DraftBrief is told to look in the codebase folder for what the inputs leave out, and DraftNotes to work out from it what is established, but both have only read_data, Read and Write, with no way to list or search files. On a quick move there is no context.md naming any path, so the brief or notes are written without the code or with guessed places. DraftClosing, which has the same need, does have Grep and Glob. (it says: "Whoever acts next on an item, an agent, a human or the reporter, can start from its state and comment alone.") Suggested: Give DraftBrief and DraftNotes the Grep and Glob tools.
- high `Triage`: No criterion says what the comment for each state must hold. A run that posts an empty comment, a ready-for-human comment without the reason it can't be delegated, or needs-info notes asking for 'more details' meets every criterion, though the goal rests on the comment alone. (it says: "same structure as an agent brief, but note why it can't be delegated (judgment calls, external access, design decisions, manual testing).") Suggested: Add criteria per state: ready-for-agent has a brief posted per AGENT-BRIEF.md (on a quick move, unless the maintainer declined it); ready-for-human has the same structure plus why it can't be delegated; needs-info has triage notes with everything established, including what grilling resolved, and specific, actionable questions for the reporter.
- high `Triage`: No criterion, end or result mentions verifying the claim. A full triage can grill and brief an agent on a bug nobody reproduced or a PR nobody ran, and the maintainer is never told the result. (it says: "Before any grilling, check that the claim holds up. For a bug, reproduce it from the reporter's steps. For a PR, confirm the diff does what it claims: check it out, run the relevant tests or commands. Report what happened: confirmed (with code path), failed, or insufficient detail") Suggested: Add a criterion: in a full triage not directed to wontfix or needs-triage, the claim was checked before any grilling (bug reproduced, PR checked out and run) and the maintainer was told confirmed with code path, failed, or insufficient detail.
- high `Triage`: The contract promises only that the applied state is the one directed, not that the maintainer first got a reasoned recommendation. The redundancy check with where it looked, and the prior-rejection check, are not promised either, so a run may ask for a state with nothing to decide on. (it says: "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary relevant to the request (including whether it's already implemented). Wait for direction.") Suggested: Add a criterion: before directing a full triage, the maintainer was shown a recommended category and state with reasoning, a codebase summary, whether it is already implemented and where that was searched, and any resembling .out-of-scope/ rejection.
- high `Triage`: The wontfix criterion covers only closing and the rejected enhancement. An already-implemented item may be closed without pointing to the code, or be written into .out-of-scope/, and a bug may be closed with no explanation; all of these pass. (it says: "Point to where it lives; do **not** write to `.out-of-scope/` (that KB is for *rejected* requests, not built ones).") Suggested: Extend the wontfix criterion: an already-implemented item's comment points to where the change lives and nothing is written to .out-of-scope/; a rejected bug's comment gives a polite explanation before closing.
- high `Triage`: The attention criterion asks only for three buckets with counts and lines; it never says which items belong in them. A list with every needs-info item, or with collaborators' PRs and no tags, passes. (it says: "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`. Discovery surfaces only *external* PRs") Suggested: Name the buckets in the criterion: unlabeled, needs-triage, and needs-info with reporter activity since the last triage notes, oldest first, each with a one-line summary; when PRs are in scope, only external PRs are included and every line is tagged [PR] or [issue].
- high `Triage`: Nothing is promised for an item that already has triage notes. A run may ignore the reporter's answers and ask again what was settled, without failing any criterion. (it says: "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions.") Suggested: Add a criterion, when prior triage notes exist: the maintainer was shown which outstanding questions the reporter has answered before continuing, and no resolved question was asked again.
- high `Triage`: Grilling appears only as a value of `decision`. Nobody can check that it happened when the maintainer chose it, or that the glossary and ADRs were updated; those changes to the codebase are not declared anywhere. (it says: "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land.") Suggested: Add a criterion: grilling took place only when the maintainer chose it after seeing the verification, went in rounds of questions, and the domain terms and decisions it settled are in GLOSSARY.md or the ADRs.
- high `Triage`: The quick-move criterion does not say the maintainer is asked about a brief. An item can go to ready-for-agent without a brief and without the maintainer ever having been offered one. (it says: "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief.") Suggested: Add a criterion: on a quick move to ready-for-agent, the maintainer was asked whether they want an agent brief, and it was posted if they did.
- medium `Triage`: The unusual-transition criterion applies only when a full triage ended in one. On a quick move the maintainer confirms the role changes, but no one has to tell them the transition is unusual, although the source limits the flag to no route. (it says: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding.") Suggested: Make the criterion hold for any unusual transition: it was flagged as unusual to the maintainer and made only after they confirmed, on a quick move within its one confirmation.
- medium `Triage`: The cancelled end promises that the item keeps its roles. The owner settled that a later stop leaves whatever was already applied in place, so a run stopped after a role change either breaks this promise or has to undo the change. (it says: "If they stop later, whatever was already posted or applied stays, nothing further is done, and the triager says what was and was not done.") Suggested: Word the cancelled end as: the maintainer stopped, nothing further was done, whatever was already posted or applied stays, and notice says what was and was not done.
- high `Triage`: Review finding 3 is only partly put right. The redundancy search's locations and any resembling .out-of-scope/ rejection are now promised as "gathered before the recommendation", but no criterion says the maintainer is shown them. A run that finds an earlier rejection and keeps it to itself, or says 'not implemented' without saying where it looked, meets every criterion, and the maintainer directs without knowing. (it says: "read `.out-of-scope/*.md` and surface any that resembles this request.") Suggested: Extend the criterion on what the maintainer was shown before directing: it also includes where the existing implementation was searched for and any .out-of-scope/ rejection that resembles the request.
- medium `Triage`: Review finding 5 is put right except for one demand: the criteria tag lines "with PRs in it" and bar non-external PRs, but none says external PRs must be in the list when the tracker config puts PRs in scope. A run that lists issues only, in a repo that triages PRs, meets every criterion, and waiting external PRs are never seen. (it says: "When PRs are in scope, include external PRs in these buckets and tag each line `[PR]` or `[issue]`.") Suggested: Say in the attention criterion: when the tracker config puts PRs in scope, the buckets include the external PRs that belong in them, and no other PRs, and every line is tagged [PR] or [issue].

What the last round sent back was then checked by code only.

Open, each worth an issue:

- high `Triage/Apply`: ResolveConflict overwrites currentStates with the single role the maintainer named, but the tracker still carries all the conflicting labels. Apply is told to change nothing when the state labels are no longer those the item was read with, and currentStates is its only record of them. After every resolved conflict it therefore sees a mismatch and ends heldBack/stopped, so the conflict the maintainer settled is never repaired. (it says: "An item with conflicting state roles was changed only after the maintainer said which holds.") Suggested: Keep the roles as read by Lookup in a separate variable that ResolveConflict does not touch, and have Apply compare the tracker's labels with that one.
- medium `Triage/Lookup`: Lookup neither records nor returns whether the item is closed, and nothing before Apply looks at it. A closed item, such as a wontfix one the maintainer wants back in needs-triage, goes through all the questions and drafting, and ConfirmMove even says it `stays open`. Apply then always holds back because the item is closed already, so the confirmed move can never be made. (it says: "move it to the state the maintainer names") Suggested: Have Lookup return whether the item is closed, then either tell the maintainer at once or show the reopening in the confirmation and let Apply reopen it; let Apply hold back only when that differs from what was read.
- medium `Triage/GrillStopped`: The notice is only `Grill stopped: ` plus the reason, although Grill may already have changed GLOSSARY.md and ADRs in the codebase. The same holds for DraftBriefStopped, DraftNotesStopped, DraftClosingStopped and DraftProgressStopped after a grilling; none says that nothing was posted or applied. The maintainer is left with changed domain documents that the notice does not mention, while the cancelled ends do say it. (it says: "What the maintainer is told when the run gives no result: why, what was done and what was not.") Suggested: Add to these notices that nothing was posted or applied and the item keeps its roles, and that glossary and ADR changes made while grilling, if any, stay in the codebase.

## Findings

- untested `cover:Triage/Pick`: no generated path sends picked (a path made for it stops: Pick sends reask, not picked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Triage/Lookup`: no generated path sends prFound (a path made for it stops: Apply sends revise, not readyForAgent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 2 more: Triage/ReportImplemented (no generated path sends wontfixRecommended); Triage/DraftProgress (no generated path sends noProgress)
- untested `cover:Triage/AskMove`: no generated path sends closeDetailed (a path made for it stops: AskMove sends reask, not closeDetailed): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 8 more: Triage/WhyClosed (no generated path sends bugRejectionDue, enhancementRejectionDue); Triage/DraftClosing (no generated path sends bugRejectionDrafted, enhancementRejectionDrafted); Triage/ClosePosting (no generated path sends closeConfirmationDue); Triage/ConfirmClose (no generated path sends closeConfirmed, cancelled); Triage/Close (no generated path sends closedOutOfScope, heldBack, trackerDown); Triage/DraftClosingStopped (no generated path sends stopped); Triage/CloseStopped (no generated path sends stopped); Triage/EndStopped (no generated path sends stopped)
- untested `cover:Triage/Settle`: no generated path sends closeChosen (a path made for it stops: Settle sends outcomeChosen, not closeChosen): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen
- untested `cover:Triage/Outcome`: no generated path sends humanBriefDue, notesDue, progressDue (humanBriefDue, notesDue: a path made for it stops: Direct sends verifyDirected, not closeDirected; progressDue: a path made for it stops: Pick sends reask, not picked): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `attention-shown` | `attentionShown` | the shortest route to the end `attentionShown` |
| `ready-shown` | `readyShown` | the shortest route to the end `readyShown` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `settle-outcome-chosen` | `readyForAgent` | `Settle` sends `outcomeChosen` back to `TransitionCheck` once |
| `grill-shaped` | `readyForAgent` | `Grill` sends `shaped` back to `Settle` twice, the second round with the same answers |
| `answer-round-round-answered` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers |
| `outcome-closing-due` | `wontfix` | `Outcome` sends `closingDue` back to `WhyClosed` once |
| `posting-confirmation-due` | `readyForAgent` | `Posting` sends `confirmationDue` back to `ConfirmMove` once |
| `interpret-revised` | `readyShown` | the check sends a malformed answer back once: `Interpret`, `ListReady` |
| `list-attention-revised` | `attentionShown` | the check sends a malformed answer back once: `ListAttention` |
| `verify-revised` | `readyForAgent` | the check sends a malformed answer back once: `Verify`, `DraftBrief` |
| `grill-revised` | `readyForAgent` | the check sends a malformed answer back once: `Grill` |
| `interpret-check-failed` | `stopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `list-attention-stopped` | `stopped` | `ListAttention` sends `stopped` |
| `list-attention-check-failed` | `stopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `stopped` | `ListAttention` sends `failed` |
| `list-ready-nothing-waiting` | `nothingWaiting` | `ListReady` sends `nothingWaiting` |
| `list-ready-stopped` | `stopped` | `ListReady` sends `stopped` |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `lookup-check-failed` | `stopped` | `Lookup` sends `checkFailed` |
| `lookup-failed` | `stopped` | `Lookup` sends `failed` |
| `resolve-conflict-conflict-left` | `cancelled` | `ResolveConflict` sends `cancelled` (`conflictLeft`), declined |
| `move-check-move-unusual` | `readyForAgent` | `MoveCheck` sends `moveUnusual` |
| `ask-move-move-dropped` | `cancelled` | `AskMove` sends `cancelled` (`moveDropped`), declined |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `stopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `stopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` |
| `report-implemented-check-failed` | `stopped` | `ReportImplemented` sends `checkFailed` |
| `report-implemented-failed` | `stopped` | `ReportImplemented` sends `failed` |
| `direct-no-direction` | `cancelled` | `Direct` sends `cancelled` (`noDirection`), declined |
| `verify-claim-failed` | `readyForAgent` | `Verify` sends `claimFailed` |
| `verify-detail-missing` | `readyForAgent` | `Verify` sends `detailMissing` |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `settle-outcome-left` | `cancelled` | `Settle` sends `cancelled` (`outcomeLeft`), declined |
| `grill-check-failed` | `stopped` | `Grill` sends `checkFailed` |
| `grill-failed` | `stopped` | `Grill` sends `failed` |
| `answer-round-grilling-left` | `cancelled` | `AnswerRound` sends `cancelled` (`grillingLeft`), declined |
| `draft-brief-check-failed` | `stopped` | `DraftBrief` sends `checkFailed` |
| `draft-brief-failed` | `stopped` | `DraftBrief` sends `failed` |
| `draft-human-brief-check-failed` | `stopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `confirm-move-move-refused` | `cancelled` | `ConfirmMove` sends `cancelled` (`moveRefused`) |
| `confirm-move-move-refused-2` | `cancelled` | `ConfirmMove` sends `cancelled` (`moveRefused`), declined |
| `apply-held-back` | `stopped` | `Apply` sends `heldBack` |
| `apply-tracker-down` | `stopped` | `Apply` sends `trackerDown` |
| `apply-check-failed` | `stopped` | `Apply` sends `checkFailed` |
| `apply-failed` | `stopped` | `Apply` sends `failed` |
| `ask-move-move-detailed-sets` | `readyForAgent` | `AskMove` sets `direction` where `has(answer.direction)` |
| `ask-move-move-detailed-sets-2` | `readyForAgent` | `AskMove` sets `direction` where not `has(answer.direction)` |
| `direct-verify-directed-sets-2` | `readyForAgent` | `Direct` sets `direction` where not `has(answer.direction)` |
| `settle-grill-asked-sets` | `readyForAgent` | `Settle` sets `direction` where `has(answer.direction)` |
| `settle-grill-asked-sets-2` | `readyForAgent` | `Settle` sets `direction` where not `has(answer.direction)` |
| `transition-check-unusual-outcome-closing-due` | `wontfix` | `TransitionCheck` sends `unusual`, then `Outcome` sends `closingDue` |
| `move-comment-move-to-human-ready-for-human` | `readyForHuman` | `MoveComment` sends `moveToHuman`, then the end `readyForHuman` |
| `move-comment-move-to-triage-needs-triage` | `needsTriage` | `MoveComment` sends `moveToTriage`, then the end `needsTriage` |
| `move-comment-move-to-info-needs-info` | `needsInfo` | `MoveComment` sends `moveToInfo`, then the end `needsInfo` |
| `conflict-conflicting-unusual` | `cancelled` | `Conflict` sends `conflicting`; there `TransitionCheck` sends `unusual` |
| `ask-move-move-detailed-arm-1-move-to-human` | `cancelled` | `AskMove` sends `moveDetailed` by the arm 1 of its condition: `vars.targetState in ["ready-for-human", "needs-info", "needs-triage"]`; there `MoveComment` sends `moveToHuman` |
| `answer-round-round-answered-asked-again` | `readyForAgent` | `AnswerRound` sends `roundAnswered` back to `Grill` twice, the second round with the same answers; asked again first (a needed answer left blank): `AnswerRound` (speculative) |

Notes:
- no writer of currentStates before it is read
- path ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path wontfix dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path pick-picked dropped: not realizable by the generated data (Pick sends reask, not picked)
- path settle-close-chosen dropped: not realizable by the generated data (Settle sends outcomeChosen, not closeChosen)
- path confirm-unusual-unusual-confirmed dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path outcome-human-brief-due dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path outcome-notes-due dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path lookup-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path report-implemented-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-human-brief-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-notes-revised dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path draft-closing-revised dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path lookup-pr-found dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path move-comment-move-to-triage dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path confirm-unusual-unusual-refused dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path confirm-unusual-unusual-refused-2 dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path why-closed-bug-rejection-due dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path why-closed-enhancement-rejection-due dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path draft-closing-bug-rejection-drafted dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path draft-closing-enhancement-rejection-drafted dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path draft-closing-check-failed dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path draft-closing-failed dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path confirm-close-close-refused dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path confirm-close-close-refused-2 dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path close-closed-out-of-scope dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path close-held-back dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path close-tracker-down dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path close-check-failed dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path close-failed dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path draft-progress-no-progress dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path gather-gathered-arm-1 dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path gather-gathered-arm-2 dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path direct-park-directed-sets dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path direct-park-directed-sets-2 dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path settle-close-chosen-sets dropped: not realizable by the generated data (Settle sends outcomeChosen, not closeChosen)
- path settle-close-chosen-sets-2 dropped: not realizable by the generated data (Settle sends outcomeChosen, not closeChosen)
- path conflict-conflicting-transition-check-unusual dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path move-check-move-unusual-move-comment-move-to-human dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path move-check-move-unusual-move-comment-move-to-triage dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path move-check-move-unusual-move-comment-move-to-info dropped: not realizable by the generated data (Apply sends revise, not readyForAgent)
- path transition-check-unusual-outcome-notes-due dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path conflict-conflicting-ready-for-human dropped: not realizable by the generated data (TransitionCheck sends unusual, not usual)
- path conflict-conflicting-needs-info dropped: not realizable by the generated data (TransitionCheck sends unusual, not usual)
- path conflict-conflicting-wontfix dropped: not realizable by the generated data (TransitionCheck sends unusual, not usual)
- path conflict-conflicting-needs-triage dropped: not realizable by the generated data (TransitionCheck sends unusual, not usual)
- path move-check-move-unusual-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path move-check-move-unusual-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path move-check-move-unusual-wontfix dropped: not realizable by the generated data (AskMove sends reask, not closeDetailed)
- path move-check-move-unusual-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path move-comment-move-to-human-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path move-comment-move-to-human-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path move-comment-move-to-triage-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path move-comment-move-to-triage-needs-info dropped: not realizable by the generated data (Apply sends revise, not needsInfo)
- path move-comment-move-to-info-ready-for-human dropped: not realizable by the generated data (Apply sends revise, not readyForHuman)
- path move-comment-move-to-info-needs-triage dropped: not realizable by the generated data (Apply sends revise, not needsTriage)
- path transition-check-unusual-ready-for-human dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path transition-check-unusual-needs-info dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path transition-check-unusual-needs-triage dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path outcome-human-brief-due-ready-for-human dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path outcome-human-brief-due-needs-info dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path outcome-human-brief-due-needs-triage dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path outcome-notes-due-ready-for-human dropped: not realizable by the generated data (Direct sends verifyDirected, not closeDirected)
- path settle-close-chosen-sets-sent-back dropped: not realizable by the generated data (Settle sends outcomeChosen, not closeChosen)
- path settle-close-chosen-sets-2-sent-back dropped: not realizable by the generated data (Settle sends outcomeChosen, not closeChosen)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-asks-grilling` | Who decides that a request needs grilling? | The maintainer, after seeing the verification. The triager may recommend grilling when the request is underspecified, but the maintainer decides. The text says only "Grill (if needed). If the request needs fleshing out" and does not name who judges; this choice follows the maintainer-directed flow ("Wait for direction"). | assume | Settle (the maintainer asks for grilling or not); Verify's Grilling section holds the triager's recommendation |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes. The maintainer may stop while the run waits for them to pick an item. Nothing has been applied at that point, so the run ends with no changes to the tracker. If they stop later, whatever was already posted or applied stays, nothing further is done, and the triager says what was and was not done. This is common practice; the text says only "The maintainer can override at any time". | assume | Pick.pickStopped and every other form's decline lead to the end cancelled, whose notice says what was and was not done; Apply and Close report what it did |
| `verify-before-close` | When the maintainer directs an item to wontfix or needs-triage after the recommendation, is its claim still verified first? | No, the outcome is applied next. A maintainer who directs wontfix or needs-triage has made the call, and verification mainly serves grilling and the agent brief ("A confirmed verification makes a much stronger agent brief"), neither of which follows these outcomes. | assume | Direct.parkDirected and Direct.closeDirected go to Transition, past Verify |
| `quick-move-comment` | Does a quick move to needs-info, ready-for-human or needs-triage post the comment that state gets in a full triage? | Yes, the comment that state calls for is drafted, shown in the confirmation and posted: triage notes for needs-info and the brief-structured comment for ready-for-human, because without it the reporter or implementer does not know what is needed. For needs-triage the comment is optional, so none is posted unless there is partial progress or the maintainer asks. The text expects comments on a quick move: "Confirm what you're about to do (role changes, comment, close), then act." | assume | AskMove, MoveComment and the draft steps; ConfirmMove and ConfirmClose show the comment before Apply or Close posts it |
| `unusual-refused` | What happens when the maintainer refuses a transition flagged as unusual? | The run stops and the item keeps its roles. A refused confirmation means nothing is applied, and the maintainer can give a new instruction at any time. | assume | ConfirmUnusual.unusualRefused, ConfirmMove.moveRefused and ConfirmClose.closeRefused lead to the end cancelled |
| `tracker-down` | What happens when the tracker refuses a call or is down? | The run stops and says what was done and what was not, so the maintainer can rerun it without duplicating comments. This is common practice; the text is silent. | fact | trackerDown of ListAttention, ListReady, Lookup, Apply and Close leads to the end stopped; the notice of Apply and Close lists Done and Not done, and neither posts a comment twice |

## Outside systems and their fakes

- tracker: The project issue tracker, reached with the gh command. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- codebase: The project's repository: its code, glossary, ADRs, tracker config and .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/app`, made by `fixtures/setup.sh`; agents reach it through the start parameter `codebase`.
- guides: The skill's own reference documents, AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `guides`.

## Departures (what the model cannot express)

- The maintainer overrides the state at the questions the run asks them, or with a new request to move the item, not in the middle of an agent's step.: A run hears a person only where it waits for one. (source: "The maintainer can override at any time")
- That each bucket is oldest first is asked of the triager and not checked.: The rules cannot compare neighbours in a list. (source: "present three buckets, oldest first")

## Assumptions and ambiguities

- A full triage of an unlabeled item counts as its needs-triage stage, so settling it is not flagged; a quick move of one past needs-triage is.: The full triage is the evaluation needs-triage stands for. (source: "an unlabeled issue normally goes to `needs-triage` first")
- The tracker config and the label mapping are docs/agents/issue-tracker.md and docs/agents/triage-labels.md in the codebase.: The source says they are provided and not where. (source: "The mapping should have been provided to you")
- The maintainer names the category on a quick move.: The item must end with exactly one category role, and may have none. (source: "Every triaged issue should carry exactly one category role and one state role")
- Nothing is applied when the item was closed or relabelled since it was read.: The maintainer decided on a state that no longer holds. (source: "Confirm what you're about to do")
- On a quick move the maintainer first gives the category and what the comment needs, then confirms the drafted whole.: The confirmation has to show the comment, which cannot be drafted before that. (source: "Confirm what you're about to do (role changes, comment, close), then act")

## Out of scope

- Running the setup skill.: The run tells the maintainer to run it; it happens before a new run. (source: "tell the user to run `/setup-matt-pocock-skills`")
- The reporter's reply itself.: It comes after the run ends in needs-info; a later run finds it in the attention list and resumes from the prior notes. (source: "`needs-info` returns to `needs-triage` once the reporter replies")
- The skill's front matter.: It configures the source's own runtime. (source: "disable-model-invocation: true")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `itemNamed`, `attentionAsked`, `readyAsked`, `moveAsked`, `mappingMissing`, `notUnderstood` |
| `Triage/ListAttention` | triager | small | low | `listed`, `nothingWaiting`, `trackerDown` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `nothingWaiting`, `trackerDown` |
| `Triage/Lookup` | triager | small | low | `issueFound`, `prFound`, `itemNotFound`, `trackerDown` |
| `Triage/Gather` | triager | normal | medium | `gathered`, `implementationFound` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/ReportImplemented` | triager | small | low | `wontfixRecommended` |
| `Triage/Verify` | triager | normal | medium | `claimConfirmed`, `claimFailed`, `detailMissing` |
| `Triage/Grill` | triager | big | high | `roundAsked`, `shaped` |
| `Triage/DraftBrief` | triager | big | high | `agentBriefDrafted` |
| `Triage/DraftHumanBrief` | triager | big | high | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftClosing` | triager | normal | medium | `implementedDrafted`, `bugRejectionDrafted`, `enhancementRejectionDrafted` |
| `Triage/Close` | triager | small | medium | `closedWontfix`, `closedOutOfScope`, `heldBack`, `trackerDown` |
| `Triage/DraftProgress` | triager | small | low | `progressDrafted`, `noProgress` |
| `Triage/Apply` | triager | small | medium | `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `heldBack`, `trackerDown` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4502 lines of JSON; 1 process(es), 53 leaves (16 agent), 60 states with composites;
- library: 114 generated files, 26448 lines; 73 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (codebase, request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, itemNumber, notice, requestKind, targetState
  Note over Triage: ItemState
  Triage->>Triage_agent: Lookup (item.md, codebase, itemNumber, repo)
  Triage_agent-->>Triage: item.md, Lookup_rounds, currentStates, itemKind, notice, reporterReplied, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Note over Triage: again: Lookup —prFound→ Conflict
  Note over Triage: again: Lookup —failed→ LookupStopped
  Note over Triage: Attention
  Triage->>Triage_agent: ListAttention (attention.md, codebase, repo)
  Triage_agent-->>Triage: attention.md, ListAttention_rounds, attentionItems, notice, prsInScope
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: ListAttention —failed→ ListAttentionStopped
  Triage->>Triage_agent: ListReady (ready.md, codebase, repo)
  Triage_agent-->>Triage: ready.md, ListReady_rounds, notice
  Note over Triage: QuickMove
  Triage->>role_maintainer: AskMove: asks askMove
  role_maintainer-->>Triage: answers askMove
  Note over Triage: again: MoveCheck —moveUnusual→ AskMove
  Note over Triage: Assessment
  Triage->>Triage_agent: Gather (context.md, item.md, codebase, itemKind, reporterReplied)
  Triage_agent-->>Triage: context.md, Gather_rounds, foundAt, implementedAt
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState
  Triage->>Triage_agent: ReportImplemented (context.md, item.md, recommendation.md, implementedAt, itemKind)
  Triage_agent-->>Triage: recommendation.md, ReportImplemented_rounds, recommendedCategory, recommendedState
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Gather —failed→ GatherStopped
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: again: ReportImplemented —wontfixRecommended→ Direct
  Note over Triage: again: ReportImplemented —failed→ ReportImplementedStopped
  Triage->>Triage_agent: DraftBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, codebase, direction, guides, itemKind)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds, commentDue
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, item.md, verification.md, category, codebase, direction, guides, itemKind)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds, commentDue
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, item.md, verification.md, direction)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds, commentDue
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, item.md, verification.md, codebase, direction)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds, commentDue
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Note over Triage: Shaping
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, codebase, direction, itemKind, itemNumber, repo)
  Triage_agent-->>Triage: verification.md, Verify_rounds
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, codebase, direction, grillAnswers, grillQuestions, sentGrill)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, grillQuestions, sentGrill
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: Grill —failed→ GrillStopped
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Note over Triage: Transition
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>Triage_agent: DraftClosing (comment.md, context.md, grilling.md, item.md, kbEntry.md, verification.md, category, codebase, direction, guides, implementedAt, wontfixWhy)
  Triage_agent-->>Triage: comment.md, kbEntry.md, DraftClosing_rounds, kbFile, kbPath
  Triage->>Triage_agent: Apply (comment.md, category, codebase, commentDue, currentStates, itemKind, itemNumber, repo, targetState)
  Triage_agent-->>Triage: Apply_rounds, appliedRoles, closed, commentUrl, notice
  Triage->>role_maintainer: ConfirmClose: asks confirmClose
  role_maintainer-->>Triage: answers confirmClose
  Triage->>Triage_agent: Close (comment.md, kbEntry.md, category, codebase, currentStates, itemKind, itemNumber, kbPath, repo)
  Triage_agent-->>Triage: Close_rounds, appliedRoles, closed, commentUrl, kbWritten, notice
  Note over Triage: again: Interpret —moveAsked→ ItemState
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: ItemState —resolved→ Route
  Note over Triage: again: Attention —picked→ ItemState
  Note over Triage: again: ListReady —failed→ ListReadyStopped
  Note over Triage: again: Assessment —closeDirected→ Transition
  Note over Triage: again: DraftBrief —failed→ DraftBriefStopped
  Note over Triage: again: WhyClosed —bugRejectionDue→ DraftClosing
  Note over Triage: again: WhyClosed —enhancementRejectionDue→ DraftClosing
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ Posting
  Note over Triage: again: DraftHumanBrief —failed→ DraftHumanBriefStopped
  Note over Triage: again: DraftProgress —progressDrafted→ Posting
  Note over Triage: again: DraftProgress —noProgress→ Posting
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: DraftNotes —notesDrafted→ Posting
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: Shaping —outcomeChosen→ Transition
  Note over Triage: again: Shaping —closeChosen→ Transition
  Note over Triage: again: Transition —unusualConfirmed→ Outcome
  Note over Triage: again: Posting —confirmationDue→ ConfirmMove
  Note over Triage: again: Posting —directionGiven→ Apply
  Note over Triage: again: DraftClosing —bugRejectionDrafted→ ClosePosting
  Note over Triage: again: DraftClosing —enhancementRejectionDrafted→ ClosePosting
  Note over Triage: again: DraftClosing —failed→ DraftClosingStopped
  Note over Triage: again: Apply —trackerDown→ EndStopped2
  Note over Triage: again: Apply —failed→ ApplyStopped
  Note over Triage: again: Outcome —agentBriefDue→ DraftBrief
  Note over Triage: again: Outcome —humanBriefDue→ DraftHumanBrief
  Note over Triage: again: Outcome —notesDue→ DraftNotes
  Note over Triage: again: Outcome —progressDue→ DraftProgress
  Note over Triage: again: Outcome —closingDue→ WhyClosed
  Note over Triage: again: ConfirmClose —closeConfirmed→ Close
  Note over Triage: again: Close —closedOutOfScope→ EndWontfix
  Note over Triage: again: Close —trackerDown→ EndStopped
  Note over Triage: again: Close —failed→ CloseStopped
```

