# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (4223 lines) into 114 files (24457 lines). 71 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Triage/process.fsm.json: EnterTriage.notApplied "The triager found the item changed meanwhile and left it." joins two facts ("and left"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Triage/process.fsm.json: Settle.wontfixSettled "The maintainer settled on wontfix and said why." joins two facts ("and said"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Triage 186 pairs, 78 covering routes; 45 ms)
cases: ok (56 table leaves, 16289 cases, 77 from cases.json; 2243 ms)
  warning   NO CASE Triage/Intake/ReadItem: prRead: no case makes its rule hold (when outputs.event == "prRead" && has(outputs.itemKind) && trim(outputs.itemKind) != "" && has(outputs.title) && trim(outputs); it reads outputs.itemKind, outputs.title, outputs.reporter, outputs.currentCategory, outputs.reporterReplied, outputs.currentStates together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  warning   NO CASE Triage/Intake/ResolveConflict: resolved: no case makes its rule hold (when forms.resolveConflict.status == "answered" && (forms.resolveConflict.value.state in vars.currentStates)); it reads forms.resolveConflict.value.state, vars.currentStates together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  warning   NO CASE Triage/Evaluate/Verify: claimFailed: no case makes its rule hold (when outputs.event == "claimFailed" && "verification.md" in files && files["verification.md"] != "" && hasHeading(files["veri); unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  warning   NO CASE Triage/Evaluate/Grill: shaped: no case makes its rule hold (when outputs.event == "shaped" && "grilling.md" in files && files["grilling.md"] != "" && hasHeading(files["grilling.md"], "S); it reads files["grilling.md"], vars.sentGrill together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  warning   NO CASE Triage/DraftBugRejection: bugRejectionDrafted: no case makes its rule hold (when outputs.event == "bugRejectionDrafted" && "comment.md" in files && files["comment.md"] != "" && ((("comment.md" in files); unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  warning   NO CASE Triage/DraftRejection: rejectionDrafted: no case makes its rule hold (when outputs.event == "rejectionDrafted" && "comment.md" in files && files["comment.md"] != "" && has(outputs.rejectionRecord); it reads files["comment.md"], outputs.rejectionRecord together: give a case in processes/cases.json, or fix the rule; unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  warning   NO CASE Triage/DraftProgress: progressDrafted: no case makes its rule hold (when outputs.event == "progressDrafted" && "comment.md" in files && files["comment.md"] != "" && ((("comment.md" in files) ? ); unproved: the witness route's data could not be built (Triage/CheckLabels: the simulated data takes setupNeeded, not mapped (the route's earlier inputs decide it))
  unreached Triage/Intake/ReadItem: rule 2 (prRead) never holds in 3104 cases
  unreached Triage/Intake/ResolveConflict: rule 1 (resolved) never holds in 98 cases
  unreached Triage/Evaluate/Verify: rule 2 (claimFailed) never holds in 81 cases
  unreached Triage/Evaluate/Grill: rule 2 (shaped) never holds in 223 cases
  unreached Triage/DraftBugRejection: rule 1 (bugRejectionDrafted) never holds in 40 cases
  unreached Triage/DraftRejection: rule 1 (rejectionDrafted) never holds in 96 cases
  unreached Triage/DraftProgress: rule 1 (progressDrafted) never holds in 94 cases
  paths-needed: 29 crossings, 29 covered, 0 no path checks; keep 3 of 72 paths: answer-round-cancelled, post-comment-not-applied, real-check-transition-usual-arm-1
  branches: 30 decision branches, 30 taken by a path
PASS       answer-round-cancelled (cancelled)
PASS       apply-needs-info-check-failed (stopped)
PASS       apply-needs-info-failed (stopped)
PASS       apply-needs-info-not-applied (notApplied)
PASS       apply-roles-check-failed (stopped)
PASS       apply-roles-failed (stopped)
PASS       apply-roles-not-applied (notApplied)
PASS       cancelled (cancelled)
PASS       check-states-no-state (notApplied)
PASS       check-transition-usual-arm-1 (readyForAgent)
PASS       choose-outcome-human-brief-due-ready-for-human (readyForHuman)
PASS       confirm-close-cancelled (cancelled)
PASS       confirm-ready-cancelled (cancelled)
PASS       confirm-role-cancelled (cancelled)
PASS       confirm-unusual-cancelled (cancelled)
PASS       confirm-unusual-unusual-approved (readyForAgent)
PASS       confirm-unusual-unusual-refused (readyForAgent)
PASS       direct-cancelled (cancelled)
PASS       draft-brief-check-failed (stopped)
PASS       draft-brief-failed (stopped)
PASS       draft-brief-revised (readyForAgent)
PASS       draft-bug-rejection-check-failed (stopped)
PASS       draft-bug-rejection-failed (stopped)
PASS       draft-human-brief-check-failed (stopped)
PASS       draft-human-brief-failed (stopped)
PASS       draft-implemented-check-failed (stopped)
PASS       draft-implemented-failed (stopped)
PASS       draft-implemented-not-applied (notApplied)
PASS       draft-notes-check-failed (stopped)
PASS       draft-notes-failed (stopped)
PASS       draft-notes-revised (needsInfo)
PASS       draft-progress-check-failed (stopped)
PASS       draft-progress-failed (stopped)
PASS       draft-rejection-check-failed (stopped)
PASS       draft-rejection-failed (stopped)
PASS       gather-check-failed (stopped)
PASS       gather-failed (stopped)
PASS       grill-check-failed (stopped)
PASS       grill-failed (stopped)
PASS       interpret-failed (stopped)
PASS       interpret-revised (nothingFound)
PASS       item-not-found (itemNotFound)
PASS       list-attention-check-failed (stopped)
PASS       list-attention-failed (stopped)
PASS       list-ready-check-failed (stopped)
PASS       list-ready-failed (stopped)
PASS       list-ready-nothing-found (nothingFound)
PASS       needs-info (needsInfo)
PASS       not-understood (notUnderstood)
PASS       nothing-found (nothingFound)
PASS       override-target-to-human-ready-for-human (readyForHuman)
PASS       override-target-to-triage-needs-triage (needsTriage)
PASS       override-target-to-wontfix-wontfix (wontfix)
PASS       post-comment-check-failed (stopped)
PASS       post-comment-failed (stopped)
PASS       post-comment-not-applied (notApplied)
PASS       read-item-check-failed (stopped)
PASS       read-item-failed (stopped)
PASS       ready-for-agent (readyForAgent)
PASS       ready-shown (readyShown)
PASS       recommend-check-failed (stopped)
PASS       recommend-failed (stopped)
PASS       resolve-conflict-cancelled (cancelled)
PASS       resolve-conflict-resolved (notApplied)
PASS       route-item-in-evaluation-needs-triage (needsTriage)
PASS       settle-cancelled (cancelled)
PASS       settle-info-settled (needsInfo)
PASS       setup-needed (setupNeeded)
PASS       stopped (stopped)
PASS       verify-check-failed (stopped)
PASS       verify-failed (stopped)
  unproved  Triage: 30 of 186 pair(s) no path's trace takes, each on a covering route: Intake/ReadItem:prRead, Attention/PickItem:picked, Attention/PickItem:reask, Intake/ResolveConflict:reask, EnterTriage:enteredTriage, EnterTriage:revise, EnterTriage:failed, Override/ConfirmReady:reask, Override/ConfirmClose:reask, Override/ConfirmRole:reask, EnterTriageStopped:stopped, EnterTriage:checkFailed …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Triage/PickItem: no generated path sends picked (a path made for it stops: ApplyRoles sends revise, not readyForAgent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 8 more: Triage/ReadItem (no generated path sends prRead); Triage/Verify (no generated path sends claimFailed, detailMissing); Triage/Settle (no generated path sends humanSettled, wontfixSettled); Triage/Grill (no generated path sends shaped); Triage/AnswerRound (no generated path sends roundAnswered); Triage/DraftBugRejection (no generated path sends bugRejectionDrafted); Triage/DraftRejection (no generated path sends rejectionDrafted); Triage/DraftProgress (no generated path sends progressDrafted)
COVER   Triage/EnterTriage: no generated path sends enteredTriage (a path made for it stops: RouteItem sends inEvaluation, not untriaged): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Triage/EnterTriageStopped (no generated path sends stopped)
COVER   Triage/CloseItem: no generated path sends notApplied (a path made for it stops: ApplyRoles sends revise, not wontfixApplied): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Triage/CloseItemStopped (no generated path sends stopped)
PHASE   Triage/DraftComment: dissolved into its parent: it shares 3 cell(s) inside while 11 cross it (a composite groups states that share cells)
EVENT   Triage/CheckLabels: unmapped → the end setupNeeded: sent as setupNeeded
EVENT   Triage/ListAttention: nothingWaiting → the end nothingFound: sent as nothingFound
EVENT   Triage/ListReady: readyListed → the end readyShown: sent as readyShown
EVENT   Triage/ListReady: noneReady → the end nothingFound: sent as nothingFound
EVENT   Triage/ReadItem: itemMissing → the end itemNotFound: sent as itemNotFound
EVENT   Triage/EnterTriage: notMoved → the end notApplied: sent as notApplied
EVENT   Triage/DraftImplemented: implementationMissing → the end notApplied: sent as notApplied
EVENT   Triage/PostComment: commentNotPosted → the end notApplied: sent as notApplied
EVENT   Triage/ApplyRoles: rolesNotApplied → the end notApplied: sent as notApplied
EVENT   Triage/ApplyNeedsInfo: rolesNotApplied → the end notApplied: sent as notApplied
EVENT   Triage/CloseItem: itemClosed → the end wontfix: sent as wontfix
EVENT   Triage/CloseItem: notClosed → the end notApplied: sent as notApplied
EVENT   Triage/InterpretStopped: interpretStopped → the end stopped: sent as stopped
EVENT   Triage/ListAttentionStopped: listAttentionStopped → the end stopped: sent as stopped
EVENT   Triage/ListReadyStopped: listReadyStopped → the end stopped: sent as stopped
EVENT   Triage/ReadItemStopped: readItemStopped → the end stopped: sent as stopped
EVENT   Triage/EnterTriageStopped: enterTriageStopped → the end stopped: sent as stopped
EVENT   Triage/GatherStopped: gatherStopped → the end stopped: sent as stopped
EVENT   Triage/RecommendStopped: recommendStopped → the end stopped: sent as stopped
EVENT   Triage/VerifyStopped: verifyStopped → the end stopped: sent as stopped
EVENT   Triage/GrillStopped: grillStopped → the end stopped: sent as stopped
EVENT   Triage/DraftBriefStopped: draftBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftHumanBriefStopped: draftHumanBriefStopped → the end stopped: sent as stopped
EVENT   Triage/DraftNotesStopped: draftNotesStopped → the end stopped: sent as stopped
EVENT   Triage/DraftImplementedStopped: draftImplementedStopped → the end stopped: sent as stopped
EVENT   Triage/DraftBugRejectionStopped: draftBugRejectionStopped → the end stopped: sent as stopped
EVENT   Triage/DraftRejectionStopped: draftRejectionStopped → the end stopped: sent as stopped
EVENT   Triage/DraftProgressStopped: draftProgressStopped → the end stopped: sent as stopped
EVENT   Triage/PostCommentStopped: postCommentStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyRolesStopped: applyRolesStopped → the end stopped: sent as stopped
EVENT   Triage/ApplyNeedsInfoStopped: applyNeedsInfoStopped → the end stopped: sent as stopped
EVENT   Triage/CloseItemStopped: closeItemStopped → the end stopped: sent as stopped
```

## Findings

- untested `cover:Triage/PickItem`: no generated path sends picked (a path made for it stops: ApplyRoles sends revise, not readyForAgent): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 8 more: Triage/ReadItem (no generated path sends prRead); Triage/Verify (no generated path sends claimFailed, detailMissing); Triage/Settle (no generated path sends humanSettled, wontfixSettled); Triage/Grill (no generated path sends shaped); Triage/AnswerRound (no generated path sends roundAnswered); Triage/DraftBugRejection (no generated path sends bugRejectionDrafted); Triage/DraftRejection (no generated path sends rejectionDrafted); Triage/DraftProgress (no generated path sends progressDrafted)
- untested `cover:Triage/EnterTriage`: no generated path sends enteredTriage (a path made for it stops: RouteItem sends inEvaluation, not untriaged): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Triage/EnterTriageStopped (no generated path sends stopped)
- untested `cover:Triage/CloseItem`: no generated path sends notApplied (a path made for it stops: ApplyRoles sends revise, not wontfixApplied): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 1 more: Triage/CloseItemStopped (no generated path sends stopped)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ready-for-agent` | `readyForAgent` | the shortest route to the end `readyForAgent` |
| `needs-info` | `needsInfo` | the shortest route to the end `needsInfo` |
| `ready-shown` | `readyShown` | the shortest route to the end `readyShown` |
| `nothing-found` | `nothingFound` | the shortest route to the end `nothingFound` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `not-understood` | `notUnderstood` | the shortest route to the end `notUnderstood` |
| `item-not-found` | `itemNotFound` | the shortest route to the end `itemNotFound` |
| `cancelled` | `cancelled` | the shortest route to the end `cancelled` |
| `stopped` | `stopped` | the shortest route to the end `stopped` |
| `resolve-conflict-resolved` | `notApplied` | `ResolveConflict` sends `resolved` back to `RouteItem` once |
| `confirm-unusual-unusual-approved` | `readyForAgent` | `ConfirmUnusual` sends `unusualApproved` back to `ChooseOutcome` once |
| `confirm-unusual-unusual-refused` | `readyForAgent` | `ConfirmUnusual` sends `unusualRefused` back to `Settle` twice, the second round with the same answers |
| `interpret-revised` | `nothingFound` | the check sends a malformed answer back once: `Interpret`, `ListAttention` |
| `draft-brief-revised` | `readyForAgent` | the check sends a malformed answer back once: `DraftBrief`, `PostComment` |
| `draft-notes-revised` | `needsInfo` | the check sends a malformed answer back once: `DraftNotes`, `ApplyNeedsInfo` |
| `interpret-failed` | `stopped` | `Interpret` sends `failed` |
| `list-attention-check-failed` | `stopped` | `ListAttention` sends `checkFailed` |
| `list-attention-failed` | `stopped` | `ListAttention` sends `failed` |
| `list-ready-nothing-found` | `nothingFound` | `ListReady` sends `nothingFound` |
| `list-ready-check-failed` | `stopped` | `ListReady` sends `checkFailed` |
| `list-ready-failed` | `stopped` | `ListReady` sends `failed` |
| `read-item-check-failed` | `stopped` | `ReadItem` sends `checkFailed` |
| `read-item-failed` | `stopped` | `ReadItem` sends `failed` |
| `check-states-no-state` | `notApplied` | `CheckStates` sends `noState` |
| `resolve-conflict-cancelled` | `cancelled` | `ResolveConflict` sends `cancelled`, declined |
| `gather-check-failed` | `stopped` | `Gather` sends `checkFailed` |
| `gather-failed` | `stopped` | `Gather` sends `failed` |
| `recommend-check-failed` | `stopped` | `Recommend` sends `checkFailed` |
| `recommend-failed` | `stopped` | `Recommend` sends `failed` |
| `direct-cancelled` | `cancelled` | `Direct` sends `cancelled`, declined |
| `verify-check-failed` | `stopped` | `Verify` sends `checkFailed` |
| `verify-failed` | `stopped` | `Verify` sends `failed` |
| `settle-info-settled` | `needsInfo` | `Settle` sends `infoSettled` |
| `settle-cancelled` | `cancelled` | `Settle` sends `cancelled`, declined |
| `grill-check-failed` | `stopped` | `Grill` sends `checkFailed` |
| `grill-failed` | `stopped` | `Grill` sends `failed` |
| `answer-round-cancelled` | `cancelled` | `AnswerRound` sends `cancelled`, declined |
| `confirm-unusual-cancelled` | `cancelled` | `ConfirmUnusual` sends `cancelled`, declined |
| `confirm-ready-cancelled` | `cancelled` | `ConfirmReady` sends `cancelled`, declined |
| `confirm-close-cancelled` | `cancelled` | `ConfirmClose` sends `cancelled`, declined |
| `confirm-role-cancelled` | `cancelled` | `ConfirmRole` sends `cancelled`, declined |
| `draft-brief-check-failed` | `stopped` | `DraftBrief` sends `checkFailed` |
| `draft-brief-failed` | `stopped` | `DraftBrief` sends `failed` |
| `draft-human-brief-check-failed` | `stopped` | `DraftHumanBrief` sends `checkFailed` |
| `draft-human-brief-failed` | `stopped` | `DraftHumanBrief` sends `failed` |
| `draft-notes-check-failed` | `stopped` | `DraftNotes` sends `checkFailed` |
| `draft-notes-failed` | `stopped` | `DraftNotes` sends `failed` |
| `draft-implemented-not-applied` | `notApplied` | `DraftImplemented` sends `notApplied` |
| `draft-implemented-check-failed` | `stopped` | `DraftImplemented` sends `checkFailed` |
| `draft-implemented-failed` | `stopped` | `DraftImplemented` sends `failed` |
| `draft-bug-rejection-check-failed` | `stopped` | `DraftBugRejection` sends `checkFailed` |
| `draft-bug-rejection-failed` | `stopped` | `DraftBugRejection` sends `failed` |
| `draft-rejection-check-failed` | `stopped` | `DraftRejection` sends `checkFailed` |
| `draft-rejection-failed` | `stopped` | `DraftRejection` sends `failed` |
| `draft-progress-check-failed` | `stopped` | `DraftProgress` sends `checkFailed` |
| `draft-progress-failed` | `stopped` | `DraftProgress` sends `failed` |
| `post-comment-not-applied` | `notApplied` | `PostComment` sends `notApplied` |
| `post-comment-check-failed` | `stopped` | `PostComment` sends `checkFailed` |
| `post-comment-failed` | `stopped` | `PostComment` sends `failed` |
| `apply-roles-not-applied` | `notApplied` | `ApplyRoles` sends `notApplied` |
| `apply-roles-check-failed` | `stopped` | `ApplyRoles` sends `checkFailed` |
| `apply-roles-failed` | `stopped` | `ApplyRoles` sends `failed` |
| `apply-needs-info-not-applied` | `notApplied` | `ApplyNeedsInfo` sends `notApplied` |
| `apply-needs-info-check-failed` | `stopped` | `ApplyNeedsInfo` sends `checkFailed` |
| `apply-needs-info-failed` | `stopped` | `ApplyNeedsInfo` sends `failed` |
| `check-transition-usual-arm-1` | `readyForAgent` | `CheckTransition` sends `usual` by the arm 1 of its condition: `vars.currentState == "needs-triage"` |
| `route-item-in-evaluation-needs-triage` | `needsTriage` | `RouteItem` sends `inEvaluation`, then the end `needsTriage` |
| `override-target-to-wontfix-wontfix` | `wontfix` | `OverrideTarget` sends `toWontfix`, then the end `wontfix` |
| `override-target-to-human-ready-for-human` | `readyForHuman` | `OverrideTarget` sends `toHuman`, then the end `readyForHuman` |
| `override-target-to-triage-needs-triage` | `needsTriage` | `OverrideTarget` sends `toTriage`, then the end `needsTriage` |
| `choose-outcome-human-brief-due-ready-for-human` | `readyForHuman` | `ChooseOutcome` sends `humanBriefDue`, then the end `readyForHuman` |

Notes:
- no writer of currentState before it is read
- no writer of state before it is read
- no writer of mode before it is read
- path ready-for-human dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForHuman)
- path needs-triage dropped: not realizable by the generated data (ApplyRoles sends revise, not needsTriage)
- path wontfix dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path not-applied dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path pick-item-picked dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path grill-shaped dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path grill-shaped-once dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path answer-round-round-answered dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path answer-round-round-answered-once dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path list-ready-revised dropped: not realizable by the generated data (ListReady sends revise, not readyShown)
- path read-item-revised dropped: not realizable by the generated data (Recommend sends revise, not recommended)
- path enter-triage-revised dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path grill-revised dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path draft-human-brief-revised dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path draft-implemented-revised dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path draft-bug-rejection-revised dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path draft-rejection-revised dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path close-item-revised dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path read-item-pr-read dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path enter-triage-check-failed dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path enter-triage-failed dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path verify-claim-failed dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path verify-detail-missing dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path settle-human-settled dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path settle-wontfix-settled dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path override-target-to-triage dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path draft-progress-progress-drafted dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path close-item-not-applied dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path close-item-check-failed dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path close-item-failed dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path check-states-no-state-arm-1 dropped: not realizable by the generated data (ReadItem sends revise, not issueRead)
- path direct-directed-sets dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path direct-directed-sets-2 dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path confirm-role-comment-wanted-sets dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path confirm-role-comment-wanted-sets-2 dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForAgent)
- path close-item-not-applied-arm-1 dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path route-item-answered-by-reporter-check-transition-usual dropped: not realizable by the generated data (RouteItem sends inEvaluation, not answeredByReporter)
- path check-states-past-triage-ready-for-human dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForHuman)
- path check-states-past-triage-needs-triage dropped: not realizable by the generated data (ApplyRoles sends revise, not needsTriage)
- path check-states-past-triage-wontfix dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path route-item-untriaged-ready-for-human dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path route-item-untriaged-needs-info dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path route-item-untriaged-needs-triage dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path route-item-untriaged-wontfix dropped: not realizable by the generated data (RouteItem sends inEvaluation, not untriaged)
- path route-item-answered-by-reporter-ready-for-human dropped: not realizable by the generated data (RouteItem sends inEvaluation, not answeredByReporter)
- path route-item-answered-by-reporter-needs-info dropped: not realizable by the generated data (RouteItem sends inEvaluation, not answeredByReporter)
- path route-item-answered-by-reporter-needs-triage dropped: not realizable by the generated data (RouteItem sends inEvaluation, not answeredByReporter)
- path route-item-answered-by-reporter-wontfix dropped: not realizable by the generated data (RouteItem sends inEvaluation, not answeredByReporter)
- path route-item-in-evaluation-ready-for-human dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForHuman)
- path route-item-in-evaluation-wontfix dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path override-target-to-wontfix-ready-for-human dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForHuman)
- path override-target-to-wontfix-needs-triage dropped: not realizable by the generated data (ApplyRoles sends revise, not needsTriage)
- path override-target-to-human-needs-triage dropped: not realizable by the generated data (ApplyRoles sends revise, not needsTriage)
- path override-target-to-human-wontfix dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)
- path override-target-to-triage-ready-for-human dropped: not realizable by the generated data (ApplyRoles sends revise, not readyForHuman)
- path override-target-to-triage-wontfix dropped: not realizable by the generated data (ApplyRoles sends revise, not wontfixApplied)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `grill-who` | Who decides whether the request needs grilling, and who settles the outcome after the verification? | The maintainer, shown the verification. The triager reports the result and may recommend grilling or an outcome, but the maintainer decides whether to grill and which outcome to apply. An earlier direction stands unless the verification gives reason to revisit it. | assume | Verify writes its advice in verification.md; Settle shows it, with the earlier direction pre-filled, and the maintainer decides. |
| `end-merges:Triage.ends.notApplied` | 5 different results all end Triage as notApplied ("The outcome was not fully applied to the item, and note says what is missing."): notMoved (EnterTriage), implementationMissing (DraftImplemented), commentNotPosted (PostComment), rolesNotApplied (ApplyNeedsInfo), notClosed (CloseItem). Does whoever started it do something else after some of them, so that they need ends of their own? | No separate ends are needed: the maintainer reads the note, checks the item, and finishes by hand or runs triage again. One notApplied end is enough, provided the note also says what was already applied. | assume | The one end notApplied; every step leading there says in note what was already applied, checked against commentUrl in ApplyRoles, ApplyNeedsInfo and CloseItem. |
| `verify-always` | Is the claim verified whatever state the maintainer directs, wontfix and needs-triage included? | Yes, always, on the full triage of a specific item, whatever state the maintainer directs. The result may be failed or insufficient detail, and where there is nothing to run, a short check is enough. A quick state override does not add this step. | fact | Direct always leads to Verify, whose brief allows a short check; the Override phase does not pass through it. |
| `cancel-anytime:Triage.ends.cancelled` | the source allows cancelled at any point, but 1 waiting steps cannot end the run there (Triage/PickItem): may it happen while they wait, and what happens to the work in progress? | Yes, the maintainer may cancel while the run waits for them to pick an item; the run just ends and the list is discarded. Cancelling stops further actions; anything already posted or labelled stays and is not rolled back. | assume | PickItem declined goes to the end cancelled, as every other form does; nothing is rolled back. |
| `override-comment` | On a direct move, which comment is posted for a state other than ready-for-agent? | None, except the closing comment for wontfix (with the .out-of-scope/ entry for a rejected enhancement). For ready-for-agent, ask whether they want an agent brief and post it if they do. For other states, the maintainer can ask for a comment when confirming the actions. Any comment posted carries the AI disclaimer. | assume | ConfirmReady, ConfirmClose and ConfirmRole, whose commentWanted answer leads to DraftComment; every draft is checked for the disclaimer. |
| `first-label` | When is an unlabeled item, or a needs-info item whose reporter replied, put in needs-triage? | Before its evaluation, without asking, once the item is taken up for triage (not merely listed). This does not apply to a quick state override, where the directed role is applied directly. | assume | RouteItem: directMove goes to Override first, untriaged and answeredByReporter to EnterTriage before Evaluate. |
| `named-pr` | Is an explicitly named pull request triaged where the repository does not treat pull requests as a request surface? | Yes. The maintainer asked for that PR by name, so triaging it follows their direction. | assume | ReadItem takes a named pull request whatever prsInScope says; prsInScope only filters the lists. |

## Outside systems and their fakes

- tracker: The project's issue tracker, reached with the gh command: issues, pull requests, comments and labels. Fake: `fixtures/bin/gh` (canned answers in `fixtures/.server/gh.json`, calls logged to `fixtures/.server/log.jsonl`).
- repository: The project's codebase, checked out: its code, tests, GLOSSARY.md, ADRs and the .out-of-scope/ knowledge base. Fake: a git repository in `fixtures/shop`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repoPath`.
- reference docs: The skill's two reference documents, AGENT-BRIEF.md and OUT-OF-SCOPE.md. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `docsPath`.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- The brief stands under the heading Agent Brief, and a human's brief adds Why this needs a human: AGENT-BRIEF.md is linked but not given; a heading lets the check find the brief. (source: "same structure as an agent brief")
- A usual transition leaves needs-triage or keeps the state; any other is flagged: These are the transitions the source lists, the way back from needs-info being taken before the evaluation. (source: "flag transitions that look unusual")
- On a direct move the unusual transition is flagged in the confirmation itself: The confirmation already asks before anything is done. (source: "The maintainer can override at any time")
- The maintainer names the category on a direct move: Every triaged item carries one category, and the item may have none. (source: "exactly one category role and one state role")

## Out of scope

- disable-model-invocation: true: It configures the skill's own runtime, not the triage. (source: "disable-model-invocation: true")
- Waiting for the reporter's reply: The run ends in needs-info; a later run finds the reply in the attention list or on the named item and resumes from the notes. (source: "waiting on reporter for more information")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `triageAsked`, `overrideAsked`, `attentionAsked`, `readyAsked`, `notUnderstood` |
| `Triage/ListAttention` | triager | normal | medium | `attentionListed`, `nothingWaiting` |
| `Triage/ListReady` | triager | small | low | `readyListed`, `noneReady` |
| `Triage/ReadItem` | triager | small | low | `issueRead`, `prRead`, `itemMissing` |
| `Triage/EnterTriage` | triager | small | low | `enteredTriage`, `notMoved` |
| `Triage/Gather` | triager | big | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Verify` | triager | big | medium | `claimConfirmed`, `claimFailed`, `detailMissing` |
| `Triage/Grill` | triager | big | high | `roundAsked`, `shaped` |
| `Triage/DraftBrief` | triager | big | medium | `briefDrafted` |
| `Triage/DraftHumanBrief` | triager | big | medium | `humanBriefDrafted` |
| `Triage/DraftNotes` | triager | normal | medium | `notesDrafted` |
| `Triage/DraftImplemented` | triager | normal | medium | `implementedDrafted`, `implementationMissing` |
| `Triage/DraftBugRejection` | triager | normal | medium | `bugRejectionDrafted` |
| `Triage/DraftRejection` | triager | normal | medium | `rejectionDrafted` |
| `Triage/DraftProgress` | triager | normal | medium | `progressDrafted`, `noProgress` |
| `Triage/PostComment` | triager | small | low | `commentPosted`, `commentNotPosted` |
| `Triage/ApplyRoles` | triager | small | low | `readyForAgent`, `readyForHuman`, `wontfixApplied`, `needsTriage`, `rolesNotApplied` |
| `Triage/ApplyNeedsInfo` | triager | small | low | `needsInfo`, `rolesNotApplied` |
| `Triage/CloseItem` | triager | small | low | `itemClosed`, `notClosed` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 4223 lines of JSON; 1 process(es), 56 leaves (20 agent), 61 states with composites;
- library: 114 generated files, 24457 lines; 71 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, askedState, itemNumber, mode, note
  Note over Triage: Intake
  Triage->>Triage_agent: ReadItem (itemNumber, labels, repo)
  Triage_agent-->>Triage: ReadItem_rounds, currentCategory, currentStates, itemKind, note, reporter, reporterReplied, title
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Note over Triage: again: ReadItem —prRead→ CheckStates
  Note over Triage: again: ReadItem —failed→ ReadItemStopped
  Note over Triage: Attention
  Triage->>Triage_agent: ListAttention (attention.md, externalAuthors, labels, prsInScope, repo)
  Triage_agent-->>Triage: attention.md, ListAttention_rounds, candidates, note
  Triage->>role_maintainer: PickItem: asks pickItem
  role_maintainer-->>Triage: answers pickItem
  Note over Triage: again: ListAttention —failed→ ListAttentionStopped
  Triage->>Triage_agent: ListReady (ready.md, labels, prsInScope, repo)
  Triage_agent-->>Triage: ready.md, ListReady_rounds, note, readyNumbers
  Note over Triage: Override
  Triage->>role_maintainer: ConfirmReady: asks confirmReady
  role_maintainer-->>Triage: answers confirmReady
  Triage->>role_maintainer: ConfirmClose: asks confirmClose
  role_maintainer-->>Triage: answers confirmClose
  Triage->>role_maintainer: ConfirmRole: asks confirmRole
  role_maintainer-->>Triage: answers confirmRole
  Note over Triage: again: OverrideTarget —toInfo→ ConfirmRole
  Note over Triage: again: OverrideTarget —toTriage→ ConfirmRole
  Triage->>Triage_agent: EnterTriage (itemKind, itemNumber, labels, repo)
  Triage_agent-->>Triage: EnterTriage_rounds, currentState, labelsNow, note
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (context.md, itemKind, itemNumber, repo, repoPath)
  Triage_agent-->>Triage: context.md, Gather_rounds, alreadyImplemented
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, alreadyImplemented, currentState, itemKind)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>Triage_agent: Verify (context.md, verification.md, category, direction, itemKind, itemNumber, repo, repoPath)
  Triage_agent-->>Triage: verification.md, Verify_rounds
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Grill (context.md, grilling.md, verification.md, category, direction, repoPath, roundAnswers, roundQuestions, sentGrill, state)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, roundQuestions, sentGrill
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: Gather —failed→ GatherStopped
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: again: Verify —claimFailed→ Settle
  Note over Triage: again: Verify —detailMissing→ Settle
  Note over Triage: again: Verify —failed→ VerifyStopped
  Note over Triage: again: Settle —humanSettled→ CheckTransition
  Note over Triage: again: Settle —infoSettled→ CheckTransition
  Note over Triage: again: Settle —triageSettled→ CheckTransition
  Note over Triage: again: Settle —wontfixSettled→ CheckTransition
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: Grill —failed→ GrillStopped
  Note over Triage: again: ConfirmUnusual —unusualRefused→ Settle
  Note over Triage: again: AnswerRound —roundAnswered→ Grill
  Triage->>Triage_agent: DraftBrief (comment.md, context.md, grilling.md, verification.md, category, direction, docsPath, itemKind, itemNumber, repo, repoPath)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds
  Triage->>Triage_agent: DraftHumanBrief (comment.md, context.md, grilling.md, verification.md, category, direction, docsPath, itemKind, itemNumber, repo, repoPath)
  Triage_agent-->>Triage: comment.md, DraftHumanBrief_rounds
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, grilling.md, verification.md, direction, itemKind, itemNumber, repo, reporter)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Triage->>Triage_agent: DraftImplemented (comment.md, context.md, direction, itemKind, itemNumber, repo, repoPath)
  Triage_agent-->>Triage: comment.md, DraftImplemented_rounds, implementedAt, note
  Triage->>Triage_agent: DraftBugRejection (comment.md, context.md, grilling.md, verification.md, direction, itemKind, itemNumber, repo, reporter)
  Triage_agent-->>Triage: comment.md, DraftBugRejection_rounds
  Triage->>Triage_agent: DraftRejection (comment.md, context.md, grilling.md, direction, docsPath, itemKind, itemNumber, repo, repoPath)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds, rejectionRecord
  Triage->>Triage_agent: DraftProgress (comment.md, context.md, grilling.md, verification.md, direction, itemKind, itemNumber, mode, repo)
  Triage_agent-->>Triage: comment.md, DraftProgress_rounds
  Triage->>Triage_agent: ApplyRoles (category, commentUrl, itemKind, itemNumber, labels, repo, state)
  Triage_agent-->>Triage: ApplyRoles_rounds, labelsNow, note
  Triage->>Triage_agent: ApplyNeedsInfo (category, commentUrl, itemKind, itemNumber, labels, repo, state)
  Triage_agent-->>Triage: ApplyNeedsInfo_rounds, labelsNow, note
  Triage->>Triage_agent: PostComment (comment.md, itemKind, itemNumber, rejectionRecord, repo)
  Triage_agent-->>Triage: PostComment_rounds, commentUrl, note
  Triage->>Triage_agent: CloseItem (commentUrl, itemKind, itemNumber, repo)
  Triage_agent-->>Triage: CloseItem_rounds, note, trackerStatus
  Note over Triage: again: Interpret —overrideAsked→ Intake
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: again: Intake —noState→ RouteItem
  Note over Triage: again: Intake —pastTriage→ RouteItem
  Note over Triage: again: Intake —resolved→ RouteItem
  Note over Triage: again: Attention —picked→ Intake
  Note over Triage: again: ListReady —failed→ ListReadyStopped
  Note over Triage: again: RouteItem —answeredByReporter→ EnterTriage
  Note over Triage: again: RouteItem —reopened→ Evaluate
  Note over Triage: again: Override —closeConfirmed→ ChooseOutcome
  Note over Triage: again: Override —commentWanted→ ChooseOutcome
  Note over Triage: again: EnterTriage —enteredTriage→ Evaluate
  Note over Triage: again: EnterTriage —failed→ EnterTriageStopped
  Note over Triage: again: Evaluate —usual→ ChooseOutcome
  Note over Triage: again: Evaluate —unusualApproved→ ChooseOutcome
  Note over Triage: again: NameRoles —humanRoleDue→ ApplyRoles
  Note over Triage: again: NameRoles —wontfixRoleDue→ ApplyRoles
  Note over Triage: again: NameRoles —triageRoleDue→ ApplyRoles
  Note over Triage: again: DraftBrief —failed→ DraftBriefStopped
  Note over Triage: again: DraftHumanBrief —humanBriefDrafted→ PostComment
  Note over Triage: again: DraftHumanBrief —failed→ DraftHumanBriefStopped
  Note over Triage: again: DraftNotes —notesDrafted→ PostComment
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: DraftImplemented —implementedDrafted→ PostComment
  Note over Triage: again: DraftImplemented —failed→ DraftImplementedStopped
  Note over Triage: again: DraftBugRejection —bugRejectionDrafted→ PostComment
  Note over Triage: again: DraftBugRejection —failed→ DraftBugRejectionStopped
  Note over Triage: again: DraftRejection —rejectionDrafted→ PostComment
  Note over Triage: again: DraftRejection —failed→ DraftRejectionStopped
  Note over Triage: again: DraftProgress —progressDrafted→ PostComment
  Note over Triage: again: DraftProgress —noProgress→ NameRoles
  Note over Triage: again: DraftProgress —failed→ DraftProgressStopped
  Note over Triage: again: ApplyRoles —failed→ ApplyRolesStopped
  Note over Triage: again: ApplyNeedsInfo —failed→ ApplyNeedsInfoStopped
  Note over Triage: again: PostComment —commentPosted→ NameRoles
  Note over Triage: again: PostComment —failed→ PostCommentStopped
  Note over Triage: again: CloseItem —failed→ CloseItemStopped
```

