# RESULT

The triage skill as one process, `Triage`: 28 leaves and one composite (`Listing`), every leaf an events table, 12 agent states with prompts and stand-ins, 9 forms, 10 ends of the source's story (`listed`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`, `cancelled`, `unmatched`, `unconfigured`) beside `failed` and `checkFailed`. `MAPPING.md` maps each sentence.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | valid, no warning (2 runs by hand, then inside each static check) |
| `check.sh --mapping` | `MAPPING.md: ok` |
| `check.sh --static` | `static: ok`, 30/30 states and 12 ends reached, 10 warnings, explained below |
| trial paths (`.scratch/paths`, 25) | all PASS, run in a copy of the folder with the scripted stand-ins, the layers off as the shell runs them; with the generated ones they take every decision branch and form event |
| runs | 2 of `validate` by hand, 11 of `--static` on this folder; in copies, 7 of trial paths and 4 of the generator (a fifth stopped) |
| generated paths (`--static --paths`, in a copy) | 11 generated, 11 PASS; 60 not generated, for reasons in the generator (below) |

The static check's warnings:

- **SET FAILS**, `CheckStanding`, `DecideOutcome`, `AnswerRound` (`ReadItem` too in a folder without path traces): the cases leave out, or give the wrong type to, a variable every real route has set (`category` and `grillLog` by `CheckSetup`, the `recommended…` values by `Recommend`), or test a rule on data an earlier rule takes (`CheckStanding`'s last rule on an empty list of roles).
- **READ BEFORE WRITE**, `Verify`, `DecideOutcome` (4), `Grill` (2): the witness route is impossible. It goes from a quick override (`toMove`) through `ConfirmUnusual` `reconsidered`, an event whose rule needs `mode` to be `triage`; a refused override ends on `cancelled` (two cases in `cases.json`). `Grill`'s `verification.md`: `DecideOutcome` sends an unverified item to `Verify` first (`verifyFirst`, a case and a path).

The generator (`--static --paths`) makes no path for `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented` and `rejected`. It tries the shortest route on the chart alone, which reads the request as `triageOne` and then takes `CheckStanding`'s `toMove`; that rule needs a quick override, so no data takes the route, and the route through `move` is not tried. `unconfigured` is not generated because it reuses the trial paths' start parameters, which hold the labels. The chart was not changed for it: the trial paths reach each of these ends, each loop through a person, each decision branch the generator missed. They also have to come first: without a hand path's `params` the generator leaves out the required start parameters and the engine refuses its paths. Two loops no answer can take: a re-ask of `Direct`, `DecideOutcome`, `OfferBrief`, `ConfirmUnusual` or `ConfirmMove` (their forms' schemas refuse everything no rule takes), and `ResolveConflict` back to a conflict (it leaves one role).

## Ambiguities, and what was decided

| point | decision |
| --- | --- |
| "an unlabeled issue normally goes to `needs-triage` first" and "`needs-info` returns to `needs-triage` once the reporter replies": who applies it, and when | a triage of such an item sets the role at its start (`MarkRole`), before the maintainer's direction; it posts nothing. A run the maintainer then stops leaves the item in `needs-triage`, "evaluation in progress" |
| what an "unusual" transition is | any the state-transitions paragraph does not name; keeping the same role is no transition. An unlabeled item moved straight to another role than `needs-triage` is unusual |
| "trust them" against "flag transitions that look unusual" | a usual override is only confirmed; an unusual one is flagged first, then confirmed |
| who settles the outcome after the verification and the grilling | the maintainer (`DecideOutcome`), shown the report, the recommendation's state filled in; `needs-info` is filled in when the detail was insufficient |
| "Grill (if needed)": who judges the need | `Verify` says so (`needsGrilling`), which fills in the maintainer's choice; the maintainer decides |
| "Wait for direction": what directions there are | verify the claim, or apply an outcome now ("the maintainer can override at any time"); applying is filled in when the request is already implemented |
| the claim of an issue asking for an enhancement | verified by confirming that the codebase behaves today as the issue says |
| the brief on `ready-for-agent` | always posted after a triage; on a quick override, asked. Declining that question means no brief |
| a label mapping given in part | the same as none: `unconfigured`, naming the setup command |
| an outcome without its category, or a wontfix without its reason (an override says neither) | asked of the maintainer (`CompleteOutcome`), since "exactly one category role" and the closing comment need them |
| a reason, or a wontfix's why, left empty at `DecideOutcome` | what the maintainer gave before stands while the state stays, and the form shows it; a change to the recommended state takes the recommendation's reason; a change to any other state, or to another why of a wontfix, starts without one (a wontfix is then asked for it) |
| rejecting `ConfirmMove` | ends `cancelled` with nothing done; the comment cannot be sent back for changes there |
| waiting for the reporter | the `needsInfo` end: their reply is found by a later invocation (third bucket) |
| triaging several picked items | one item a run |
| the bounds of the agents' loops | three attempts, engine practice; two where the work is an effect on the tracker, the second correcting only the record. The source sets none |
| closed items | nothing is reopened when a closed item is moved to another role: the source does not speak of it |

Assumed, not in the source: the ends `unmatched` and `cancelled`; the role name `triager` for the skill's one agent.

## Departures of the tables

- A table cannot judge whether a question is "specific and actionable", whether an explanation is polite, or whether a brief is durable: the prompts ask it; the rules check the template, the disclaimer and that each question returned is in the comment.
- No rule sees the tracker or the checkout. `MarkRole` and `Apply` return what they read back (`rolesNow`, `rolesAfter`, `commentUrl`, `closed`, `entryWritten`) and the rules compare that. `Grill`'s changes to `GLOSSARY.md` and the ADRs are listed in `grilling.md`, not checked.
- "Oldest first", counts and tags are not left to an agent: `ComposeList` sorts and counts.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `repo` | `fixtures/bin/gh` over `fixtures/.server/` (ten items; it refuses a command without `-R`, and logs each call) |
| the project's checkout | `codebase` | `fixtures/csvkit` (code with the bug of #42, `GLOSSARY.md`, an ADR, one `.out-of-scope/` entry) |
| the issue-tracker config | `trackerConfig` | `fixtures/docs/issue-tracker.md` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md: linked by the source, not given | `agentBriefDoc`, `outOfScopeDoc` | `fixtures/docs/`, short, written from what the source says of them; **pass the real ones** |
| the label mapping | `labels` (no default: without it, `unconfigured`) | in `fixtures/smoke-params.json` |
| the skills "grilling" and "domain-modeling" | called by `Grill` through the Skill tool | none: the prompt says how to work without them |

## Untested

- Every agent state with the real agent (step 5b). The stand-ins do not touch the fake tracker; its commands were tried by hand (view, list, diff, edit, comment, close, a missing `-R`), and the fixture's code shows the bugs its items report.
- The `failed` routes and the loops' bounds: the static check reaches them, no path drives them.

## Next step

The real agent on the path `triage-grilled` (#42: unlabeled, verified, grilled, briefed), as `paths/real-triage-grilled.json`, checking the fake's record (`fixtures/.server/items.json`: the labels `bug` and `status: agent`, one comment starting with the disclaimer); then `enhancement-rejected` for the `.out-of-scope/` write and the closing.

## Questions

None asked: each open point has a reading the source or ordinary practice supports, listed above.

## Review findings

| round | finding | done |
| --- | --- | --- |
| 1 | a reason, instructions or a wontfix's why given at `Direct` were lost when `DecideOutcome` left them empty | fixed: kept while the state stays, and shown in the form; the same rule no longer lends the recommendation's reason, or an earlier one, to another why of a wontfix. Trial paths `note-kept`, `wontfix-kept`, `note-follows-state`, `wontfix-other-why` |

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, askedCategory, askedItem, askedNote, askedState, askedView, askedWontfixWhy, category, item, mode, note, notice, state, unmatchedWhy, view, wontfixWhy
  Note over Triage: Listing
  Triage->>Triage_agent: ListItems (view)
  Triage_agent-->>Triage: ListItems_rounds, entries
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ReadItem (item.md, category, item)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, author, authorReplied, category, categoryRoles, itemKind, kind, notice, reporter, reporterReplied, startRoles, stateRoles
  Triage->>role_maintainer: ResolveConflict: asks resolveConflict
  role_maintainer-->>Triage: answers resolveConflict
  Triage->>Triage_agent: MarkRole (fromState, item, kind)
  Triage_agent-->>Triage: MarkRole_rounds, rolesNow
  Triage->>Triage_agent: GatherContext (context.md, item.md, item, kind)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, alreadyAt, resembles, searched
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, alreadyAt, category, fromState, item, kind, resembles)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommendedCategory, recommendedState, recommendedWhy, recommendedWontfixWhy
  Triage->>role_maintainer: ConfirmUnusual: asks confirmUnusual
  role_maintainer-->>Triage: answers confirmUnusual
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Triage->>role_maintainer: CompleteOutcome: asks completeOutcome
  role_maintainer-->>Triage: answers completeOutcome
  Triage->>role_maintainer: OfferBrief: asks offerBrief
  role_maintainer-->>Triage: answers offerBrief
  Triage->>Triage_agent: WriteBrief (comment.md, item.md, agentBriefDoc, category, commentKind, item, kind, note)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds, notDelegable
  Triage->>Triage_agent: WriteNotes (comment.md, item.md, category, commentKind, item, kind, note, reporter)
  Triage_agent-->>Triage: comment.md, WriteNotes_rounds, openQuestions
  Triage->>Triage_agent: WriteClosing (comment.md, item.md, out-of-scope.md, alreadyAt, category, commentKind, item, kind, note, outOfScopeDoc, resembles)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, WriteClosing_rounds, implementedAt, outOfScopePath
  Triage->>role_maintainer: DecideOutcome: asks decideOutcome
  role_maintainer-->>Triage: answers decideOutcome
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, category, item, kind, note)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, needsGrilling, verdict
  Triage->>role_maintainer: ConfirmMove: asks confirmMove
  role_maintainer-->>Triage: answers confirmMove
  Triage->>Triage_agent: Apply (category, commentKind, item, kind, outOfScopePath, state)
  Triage_agent-->>Triage: Apply_rounds, closed, commentUrl, entryWritten, rolesAfter
  Triage->>Triage_agent: Grill (context.md, grilling.md, item.md, verification.md, category, grillLog, item, note)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, nextQuestions, questions
  Triage->>role_maintainer: AnswerRound: asks answerRound
  role_maintainer-->>Triage: answers answerRound
  Note over Triage: again: Interpret —move→ ReadItem
  Note over Triage: again: Listing —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ CheckStanding
  Note over Triage: again: MarkRole —marked→ GatherContext
  Note over Triage: again: ConfirmUnusual —confirmed→ PlanComment
  Note over Triage: again: Direct —settled→ CheckTransition
  Note over Triage: again: CompleteOutcome —completed→ PlanComment
  Note over Triage: again: OfferBrief —briefWanted→ PlanComment
  Note over Triage: again: OfferBrief —briefSkipped→ PlanComment
  Note over Triage: again: WriteBrief —written→ PlanApply
  Note over Triage: again: WriteNotes —written→ PlanApply
  Note over Triage: again: WriteClosing —written→ PlanApply
  Note over Triage: again: DecideOutcome —settled→ CheckTransition
  Note over Triage: again: DecideOutcome —verifyFirst→ Verify
  Note over Triage: again: Verify —verified→ DecideOutcome
  Note over Triage: again: ConfirmMove —confirmed→ Apply
  Note over Triage: again: Grill —shaped→ DecideOutcome
  Note over Triage: again: AnswerRound —answered→ Grill
  Note over Triage: again: AnswerRound —stopped→ DecideOutcome
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 10 warning(s) (1 processes, 30/30 states reached, 12 ends witnessed; 28 table leaves, 35573 cases; 121 reads checked)
  time: validate 63 ms, reach 4 ms, triggers 3305 ms, dataflow 55 ms; total 3463 ms (engine load 36 ms)
  warnings: 3 RULE SET FAILS, 7 DATA READ BEFORE WRITE
warn  RULE  SET FAILS     Triage/CheckStanding: toTriage: its when holds but its set or reason fails in 101 cases, e.g. startRoles=[]; mode="move"; reporterReplied=""; conflictSettled="": No such key: index out of bounds, index 0 >= size undefined

>    1 | vars.startRoles[0]
         ^
warn  RULE  SET FAILS     Triage/DecideOutcome: grill: its when holds but its set or reason fails in 9 cases, e.g. decideOutcome answered {"next":"grill","category":"enhancement","state":"needs-info","wontfixWhy":"rejected","note":"","postProgress":false}; state=""; wontfixWhy="~"; recommendedState=absent; recommendedWontfixWhy=""; note=""; recommendedW: No such key: recommendedState

>    1 | has(forms.decideOutcome.value.note) && trim(forms.decideOutcome.value.note) != "
warn  RULE  SET FAILS     Triage/AnswerRound: answered: its when holds but its set or reason fails in 33 cases, e.g. answerRound answered {"answers":"x"}; grillLog=""; questions="": no such overload: dyn<string> + dyn<list<map<string, string>>>

>    1 | vars.grillLog + [{"questions": vars.questions, 
warn  DATA  READ BEFORE WRITE Triage/Verify file:/context.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered DecideOutcome:verifyFirst)
warn  DATA  READ BEFORE WRITE Triage/DecideOutcome recommendedCategory: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered)
warn  DATA  READ BEFORE WRITE Triage/DecideOutcome recommendedState: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered)
warn  DATA  READ BEFORE WRITE Triage/DecideOutcome recommendedWhy: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered)
warn  DATA  READ BEFORE WRITE Triage/DecideOutcome recommendedWontfixWhy: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered)
warn  DATA  READ BEFORE WRITE Triage/Grill file:/context.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered DecideOutcome:grill)
warn  DATA  READ BEFORE WRITE Triage/Grill file:/verification.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: CheckSetup:configured Interpret:triageOne ReadItem:itemRead CheckStanding:toMove CheckTransition:unusual ConfirmUnusual:reconsidered DecideOutcome:grill)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 25 of 25
PASS       already-implemented (alreadyImplemented)
PASS       attention-pick (readyForHuman)
PASS       bug-rejected (rejected)
PASS       conflict-settled (cancelled)
PASS       enhancement-rejected (rejected)
PASS       grilled-again (readyForAgent)
PASS       grilling-stopped-twice (readyForAgent)
PASS       grilling-stopped (readyForAgent)
PASS       move-called-off (cancelled)
PASS       move-incomplete-declined (cancelled)
PASS       move-unusual-refused (cancelled)
PASS       move-with-brief (readyForAgent)
PASS       move-without-brief (readyForAgent)
PASS       note-follows-state (readyForAgent)
PASS       note-kept (needsInfo)
PASS       progress-posted (needsTriage)
PASS       ready-listed (listed)
PASS       triage-grilled (readyForAgent)
PASS       unconfigured-partial (unconfigured)
PASS       unconfigured (unconfigured)
PASS       unmatched-item (unmatched)
PASS       unusual-reconsidered (needsInfo)
PASS       unusual-refused-twice (needsInfo)
PASS       wontfix-kept (rejected)
PASS       wontfix-other-why (rejected)

## generated paths (check.sh --static --paths)
time: validate 60 ms, reach 4 ms, triggers 3263 ms, dataflow 64 ms, paths 91052 ms; total 94483 ms (engine load 40 ms)
  warnings: 3 RULE SET FAILS, 7 DATA READ BEFORE WRITE
         ^
paths: 11 generated for Triage (11 pass, 0 fail), 60 not generated; ends 3/10, decision branches 18/54
  PASS paths/gen-unmatched-1.json  end unmatched (unmatched, 6 steps, 1 answers)
  PASS paths/gen-listed-1.json  end listed (listed, 5 steps, 1 answers)
  PASS paths/gen-listed-2.json  loop Pick:reask (listed, 6 steps, 2 answers)
  PASS paths/gen-unmatched-2.json  branch Interpret:triageOne (unmatched, 3 steps, 0 answers)
  PASS paths/gen-unmatched-3.json  branch Interpret:move (unmatched, 3 steps, 0 answers)
  PASS paths/gen-unmatched-4.json  branch Interpret:unmatched (unmatched, 2 steps, 0 answers)
  PASS paths/gen-listed-3.json  branch ComposeList:listed (listed, 4 steps, 0 answers)
  PASS paths/gen-cancelled-1.json  branch ReadItem:itemRead (cancelled, 5 steps, 1 answers)
  PASS paths/gen-checkFailed.json  branch CheckStanding:toMark (checkFailed, 6 steps, 0 answers)
  PASS paths/gen-cancelled-2.json  branch CheckStanding:toTriage (cancelled, 7 steps, 1 answers)
  PASS paths/gen-cancelled-3.json  branch Direct:verify (cancelled, 9 steps, 2 answers)
  not generated end unconfigured (Triage/CheckSetup: the simulated data takes configured, not unconfigured (the route's earlier inputs decide it))
  not generated end cancelled (Triage/CheckTransition: the simulated data takes usual, not unusual (the route's earlier inputs decide it))
  not generated end readyForAgent (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated end readyForHuman (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated end needsInfo (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated end needsTriage (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated end alreadyImplemented (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated end rejected (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop OfferBrief:briefWanted PlanComment:briefOpen (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop OfferBrief:briefSkipped PlanComment:briefOpen (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop CompleteOutcome:completed PlanComment:incomplete (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop AnswerRound:answered Grill:asked (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop AnswerRound:stopped DecideOutcome:grill Grill:asked (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop Grill:shaped DecideOutcome:grill (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop ConfirmUnusual:reconsidered DecideOutcome:settled CheckTransition:unusual (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop DecideOutcome:verifyFirst Verify:verified (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop ResolveConflict:resolved CheckStanding:conflicting (Triage/CheckStanding: the simulated data takes toMark, not toMove (the route's earlier inputs decide it))
  not generated loop ConfirmUnusual:reask (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop Direct:reask (Triage/Direct: no answer its form schema allows takes reask)
  not generated loop CompleteOutcome:reask (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop OfferBrief:reask (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop DecideOutcome:reask (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop ConfirmMove:reask (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated loop AnswerRound:reask (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch CheckSetup:unconfigured (Triage/CheckSetup: the simulated data takes configured, not unconfigured (the route's earlier inputs decide it))
  not generated branch CheckStanding:toMove (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch ResolveConflict:resolved (Triage/CheckStanding: the simulated data takes toMark, not toMove (the route's earlier inputs decide it))
  not generated branch Direct:settled (Triage/Finish: the simulated data takes needsTriage, not readyForAgent (the route's earlier inputs decide it))
  not generated branch DecideOutcome:verifyFirst (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch DecideOutcome:grill (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch DecideOutcome:settled (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch Grill:asked (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch Grill:shaped (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch AnswerRound:answered (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch AnswerRound:stopped (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch CheckTransition:usual (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch CheckTransition:unusual (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch ConfirmUnusual:confirmed (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch ConfirmUnusual:reconsidered (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch ConfirmUnusual:cancelled (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch PlanComment:incomplete (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch PlanComment:briefOpen (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch PlanComment:toBrief (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch PlanComment:toNotes (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
  not generated branch PlanComment:toClosing (Triage/CheckStanding: the simulated data takes conflicting, not toMove (the route's earlier inputs decide it))
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
