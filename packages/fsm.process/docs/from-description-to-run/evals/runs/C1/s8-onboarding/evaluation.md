# Evaluation: s8-onboarding, alternative C (roles), iteration C1

The evaluator reran everything on fresh copies, using a frozen copy of the skill scripts at `/tmp/claude-0/s/123476035823/scratchpad/eval/C1/s8-onboarding/scripts`:
- copies `a` and `b` (the work folder as delivered);
- copy `c` (the same processes with two hand-written evaluator paths, used only as diagnostics and never credited to the session).

The work folder was exported by alternative C: three role sessions (Analyst, Designer, Reviewer), no agent-written paths, and two generated smoke paths (one per end of `Onboarding`). It has no `LOG.md`. C8 is scored from `logs/metrics.json` and the Designer's transcript.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate-strict.txt`: `valid: Onboarding, Preparation, PreparationLine`. `self-check/check.txt:1`: `validate --strict: 0 error(s), 0 warning(s)`. My rerun printed `validate: ok; build: ok` on both a and b. |
| C2 | 0 | My rerun of `check.sh a` stopped at `LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run`, with 27 RULE findings (IMPURE, GAP, SET FAILS). With `CHECK_LAYERS=0`, both delivered paths printed `NOT ENDED`. `smoke-Onboarding-completed`: `it waits on a form: form request (root.1/FillRequest/request) is open and the path has no answer left for it`. `smoke-Onboarding-cancelled`: the same. In `inspect --history`, `FillRequest` is answered six times with `startDate: "x"`, and `CheckRequest` returns it each time (`Missing: the start date (a date as YYYY-MM-DD)`). The cancelled path pins `BeforeDayOne:cancelled` but has no `withdraw` answer and no abandon. None of the 10 minimum paths in `expectations.md` has a passing path. `routes.json` lists covering routes for every loop: request returned, two review rounds, out of stock wait/other, contract missing, dateMoved, headCancelled. The rule-case layer is not clean, though, and `static.txt` lists no rule cases per route, so nothing counts as covered by the layers. |
| C3 | 2 | `MAPPING.md` covers every stage, decision, person, wait and parallel group of the source. Withdrawal, escalation, the two-round bound with the note to the manager, the buddy and the survey are all there. One invention: `MeetNewHire cannotMeet → ReplaceBuddy` (MAPPING.md:39 and :70, "(engine) the buddy cannot come", "loop, assumed"). The source has no such step. `FillRequest abandoned → cancelled` is a declined form routed to `cancelled`, which the rubric allows. |
| C4 | 1 | Asks, table decisions, `at` timers and the child-to-parent results (`lines/<line>.json`, `tracks/preparation/*.json`) are all right. Faults: (1) The parallel work is one child type branched by a parameter: `PrepareStart` spawns `PreparationLine` with `forEach ["it","facilities","payroll","startDate"]`, then `ChooseLine` routes on `params.line`. Likewise `BeforeDayOne` spawns `Preparation` for `["preparation","offer"]` and `ChooseTrack` routes on `params.track`. `expectations.md:6` asks for "three different children … Not one child type per item", and the skill's `reference/children.md:22` says "one child process per kind". Each of `Preparation` and `PreparationLine` therefore mixes unrelated purposes, which fails the one-purpose rule for the hierarchy. (2) There are no agent states. Writing the welcome email is a person's form (`WriteWelcomeEmail` asks `welcome`), and MAPPING.md:139 says only "every role is a person". The expectations name this as the natural agent state. (3) The waits cannot be shortened by a parameter: `PlanRetry` computes `retryAt` from `state.enteredAt` and constants, and no `params.*` exists apart from `track` and `line`. A test can reach the deadlines only with a past start date, and the out-of-stock wait cannot be tested at all. The composites are `BeforeDayOne` and `PrepareStart`, and each has a description, an outcome and `outputs`. There are no agent tiers to judge (no agent states). There is no "Where this state sits" prompt to quote, because no agent job exists. |
| C5 | 2 | Event descriptions name one fact ("The hiring manager approved the email."), and the outcomes are mostly checkable ("outbox/preparation/welcome-email.md holds the email addressed to the new hire"). Several descriptions are not imperatives: `MeetNewHire` "The buddy meets the new hire on day one." (Onboarding/process.fsm.json:330), `AnswerSurvey` (:508), `ReviewWelcomeEmail` "The hiring manager reviews…" (Preparation/process.fsm.json:1010), and also `ChooseLaptop`, `ProvideContract` and `DecideEscalation`. Decision outcomes are of the form "Known whether …". The composite outcomes are produced by the children (MAPPING.md Goals). |
| C6 | 3 | There is no trigger or handler code: everything is chart tables, so there are no imports. The spawn keys are fixed (`item` over literal lists). Every loop contains a person. The one counter is `changeRounds: int(vars.changeRounds) + 1` in a table `set`, applied once per transition, so it is not a replayed handler (minor). The IMPURE findings are reads of `state.enteredAt`, which is fixed per visit, or a `timestamp()` of a date someone gave. Both are deterministic. |
| C7 | 3 | Copies a and b printed identical layer output (`diff` empty) and identical path lines (both `NOT ENDED` at the same form, 13 `FillRequest` visit events each in `inspect --history`). My hand paths on copy c also gave the same result on both runs (`PASS hand-happy-past (completed)`, `PASS hand-withdraw (cancelled)`), with the same children `{"Preparation":2,"PreparationLine":4}`. The session's runs are reproducible but prove nothing, since none ends. |
| C8 | 2 | `logs/metrics.json`: machineSec 1059 (wall 1086 less 27 s expert wait), 7 calls, `reworkCalls: 0`. The Designer's transcript has about 6 check/validate invocations (`check-c.sh` through a wrapper `check.sh`). The dead end is that the delivered paths never run, and the Designer left it as "Left: see Untested" (RESULT.md:67). |
| C9 | n/a | No agent states. |

**Total: 16 / 24**

## Expectations

| expectation | met? |
| --- | --- |
| Forms: request (asked until complete, buddy optional), review, stock, escalation, survey, contract request, follow-up | yes: `request`, `review`, `stock`, `escalation`, `survey`, `contract` (`ProvideContract`), `followUp` |
| Three different children spawned together, joined, each with its own outcome | partly: they are spawned and joined, and each writes `lines/<line>.json`, but as one child type `PreparationLine` with a fourth "startDate" deadline line |
| Request loop; review bounded to two rounds then sent with a note; out-of-stock retry the next working day, shortened in tests | the routes exist (`revisedLastRound`, `sent-without-approval.md`, `PlanRetry`/`WaitForStock`), but the retry wait cannot be shortened |
| Welcome email as an agent state with prompt and stand-in | no: it is a person's form |
| Deadline clocks from parameters, test paths shortening them | `at` timers on dates computed from the form's start date; no parameter, no test path |
| Escalation: new date loops, cancel ends `cancelled` | yes (`dateMoved → WaitForConfirmationDeadline`, `headCancelled → TellTeamsCancelled`), untested |
| Buddy assigned when none named | yes (`CheckBuddy`, `AssignBuddy`), untested |
| Low rating leads to a follow-up | yes (`CheckRating lowRating → HoldFollowUp`), untested |
| Withdrawal at any point before day one | yes: `WatchOffer` runs as a sibling child until day one. The session has no path for it. My hand path `hand-withdraw` withdrew during the parallel work and ended `cancelled`, with `shared/outbox/cancellation.md` written |
| Ends `completed`, `cancelled` | yes |
| Minimum paths (10) | 0 delivered paths pass |

## Expert answers honoured

All seven answers are honoured:
- q1: the second revision goes `revisedLastRound` with no third review, and `sent-without-approval.md` tells the manager.
- q2: `ReviewWelcomeEmail` has `at.sendAt` and sends `sendDateReached`.
- q3: `AnswerSurvey` re-asks on decline and has no deadline.
- q4: `WatchOffer` is addressed to People Ops.
- q5: on `confirmedWhileUndecided`, `CloseEscalation` writes `escalation-closed.md` and keeps the original date. My `hand-happy-past` run produced that file.
- q6: `TellTeamsCancelled` writes the cancellation to the outbox and nothing is undone.
- q7: `weekEndAt` is the fifth working day.

No answer was overridden. One remark: q5 overrode the Analyst's recommended answer, and the library follows the expert.

## Path checks

The two smoke paths pin a `route`, and the completed path's route also includes `MeetNewHire:reask`, but neither runs past `FillRequest`. Their answer lists are generic pools: 204 and 207 answers, 108 of them `equip` and 72 `stock`, with `startDate: "x"`. They answer no `desk`, `register` or `withdraw` form. No `AMBIGUOUS` lines were printed, because the paths did not all run. The checks are vacuous because no path ends.

## Findings

1. **alternative C, high.** The generated smoke answers cannot satisfy the library's own rules. `startDate: "x"` fails `CheckRequest:complete`, which the route needs. The sibling children's forms (`desk`, `register`, the offer watch's `withdraw`) get no answers. The `cancelled` route `BeforeDayOne:cancelled` gets no answer that produces it. *Fix* in `alternatives/C-roles/tools/static.mjs` (`answersFor`/`childAnswers`):
   - take each form answer from the case that layer 2 evaluated to the route's next event *after* the decision that reads it. Here that is a `CheckRequest:complete` case, or the 56 hand cases in `processes/cases.json`;
   - generate answers for every spawned child by its parameter value (`line`, `track`), not once per child process;
   - for a parallel join end, answer the child whose end the join's rule names.
2. **alternative C, high.** A library where no path ends was accepted. `tools/check-c.sh:46` files every non-PASS smoke line as advisory (`adv smoke …`), so `check.json` has `hard: 0`. The Reviewer accepted it while writing "The work folder has no path that ends" (`logs/engine-files/model/review.json`, finding 4). *Fix:*
   - in `check-c.sh`, make `NOT ENDED`/`FAIL` on a smoke path hard, which sends the work back to Design;
   - in `processes/Roles/prompts/Review.md`, make "no generated path ends" a reason to reject;
   - under C1, also let the Designer write one hand path per end when generation fails.
3. **skill / alternative C, medium.** The Designer modelled "three teams in parallel" as one child process branched on a parameter. MAPPING.md:5 justifies this with "A chart state spawns one kind of process". This also merged two unrelated tracks into `Preparation` (the preparation and the offer watch). The skill's `reference/children.md:22` prescribes "one child process per kind (`spawns: ["Legal","Budget"]`…)", and the Designer did read children.md. *Fix:* in `alternatives/C-roles/processes/Roles/prompts/Design.md` (and in `reference/children.md` itself, next to line 22), show in a few lines how a table leaf starts different kinds at once: several `spawns`, or a trigger as in `examples/processes/Trip`. Then forbid a branch-on-parameter child for different steps.
4. **alternative C, medium.** There are no agent states and the waits are not testable. The welcome email, which the source has People Ops write, became a person's form. `PlanRetry`/`WaitForStock` and the deadline waits take no parameter, so the out-of-stock wait and the in-time paths cannot be run in tests. *Fix:*
   - in `processes/Roles/prompts/Analyse.md`, make the Analyst mark writing or summarising steps as agent candidates;
   - in `Design.md`, require a start parameter for each delay or offset (for example `retryDelay`, `deadlineOffset`), with test values under `cases.json` `_params`, as `reference/waits.md` describes.
5. **engine (skill scripts), low.** The cases layer reports `IMPURE … reads the clock` for `timestamp(vars.startDate + "T00:00:00Z")`, which converts a given date (`Preparation/CheckRequest`, `ChooseLine`, `MeetNewHire`). It also reports `GAP` on every pure wait state (`WaitForSendDate: 10 of 15 cases match no rule`). These false positives make `check.sh` stop with `LAYERS FAILED` before any path runs, and RESULT.md:73–77 has to argue each one away. *Fix:* in `.claude/skills/fsm-process-from-description/scripts/cases.mjs`, count only `state.enteredAt`/now as the clock, not `timestamp(<string>)`. Do not report a GAP on a leaf whose only events are its `at` timers.
6. **scenario, low.** `expectations.md:6` "Not one child type per item" is ambiguous: it can read as forbidding exactly what is wanted. *Fix:* reword it to "three different child processes (IT, Facilities, Payroll), not one child process that branches on a parameter".

No `FRICTION:` lines exist, because the run has no LOG.md. The friction shows in RESULT.md:78: "`NOT ENDED` on both smoke paths | The generated answers give an empty start date, which `CheckRequest` rightly returns, and give nothing for Facilities, Payroll or the offer watch", and in RESULT.md:79: "32 crossings `NEEDED` | They ask for hand-written paths, which this way of working does not write".

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: generate smoke answers that satisfy the route's decisions and cover every spawned child and every join end (finding 1).
2. `alternatives/C-roles/tools/check-c.sh` (line 46) and `processes/Roles/prompts/Review.md`: treat a smoke path that does not end as hard, so it goes back to Design (finding 2).
3. `alternatives/C-roles/processes/Roles/prompts/Design.md` (with `Analyse.md`): make the Designer use one child process per kind for different parallel steps, use an agent state for writing tasks, and give every wait a test parameter (findings 3 and 4).
