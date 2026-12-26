# Evaluation: B2 / s8-onboarding (hybrid B)

Scored by a fresh-context evaluator. I reran everything from a frozen copy of the skill's scripts (`/tmp/claude-0/s/447329204693/scratchpad/eval/B2/s8-onboarding/scripts`) on copies `a` and `b` of this folder, with `FSM_CLI=<wt>/packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok`. `logs/check/validate.txt`: `valid: Onboarding, TeamPreparation`, no warning. `cli validate --strict processes`: `valid: Onboarding, TeamPreparation`. |
| C2 | 2 | 9 of the 10 minimum paths are covered and pass (see the table below). Escalation with a new date, then completion, has no path: both moved-date paths end `cancelled`. The default `check.sh <copy>` stops with `LAYERS FAILED` (9 RULE findings). With `CHECK_LAYERS=0`, as the session ran it, 16 of 22 paths pass. The 6 failing ones are generated paths: gen-cancelled-1, -8 (NOT ENDED: waits on nothing: SendWelcome), -4, -6 (route `…:reask` not found), -7 (NOT ENDED), -12 (REFUSED). They sit in `paths/`, so the folder's own check exits 1. |
| C3 | 2 | All stages, decisions, people, waits and the parallel group are in the chart (MAPPING.md, Stages, against the chart outline). Inventions: a third end `unfinished` for declines after day one (Onboarding outcome, `process.fsm.json:14`), and a MeetBuddy `unavailable` → AssignBuddy loop. The `unfinished` end costs the point. Other choices are documented interpretations: escalation as soon as a team declines, and withdrawal allowed until the email is sent "even past day one" (RESULT.md, Decisions). |
| C4 | 2 | People are `asks`. Data decisions are table rules (CheckRequest, FindBuddy, RateSurvey, CheckContract). Waits are `at` timers (Prepare `confirmBy`, HoldWelcome `sendAt`, AwaitDayOne, AwaitWeekEnd, AwaitRestock `retryAt` with `dayMs`). Children report back through `shared/prep/*-confirmed.txt`. Faults: (1) the three teams are **one** `TeamPreparation` process routed on `params.team` (`RouteTeam`), which expectations.md excludes. (2) The welcome email is a person's form, not an agent state (expectations: "a natural agent state"). (3) The composites `Welcome` and `FirstWeek` have a description and an outcome but declare no `outputs`, so outputs do not flow up. Agent tiers: there are no agent states, so there are no tiers or efforts to judge and no "Where this state sits" prompt to quote. |
| C5 | 2 | Descriptions are imperatives ("Ask IT to order the laptop…", "Wait for day one."). Outcomes are checkable. Most events name one fact. Weak spots: ReviewWelcome `acceptedAsIs` reads "The check found no approval to wait for: the email stands as it is." and depends on rule order. Two rule rows have no description (Escalate `calledOff` on decline, ReviewWelcome `acceptedAsIs` on decline). WriteWelcome and SendWelcome `offerWithdrawn` overload a decline. The Goals section of MAPPING.md maps each composite's outcome to its children. |
| C6 | 3 | There is no trigger or handler code: tables only, nothing imported. Spawn keys are fixed per visit (`item + "-v" + string(state.visit)`) with `skipIf` on confirmed teams. Every loop has a person in it (EquipHire, Request, Escalate, ReviewWelcome bounded by `maxChangeRounds`). The IT wait is bounded by `confirmBy`. |
| C7 | 3 | Copies a and b gave identical PASS, FAIL, NOT ENDED and REFUSED lines (`diff` empty). Child counts are equal per path (e.g. overdue-moved-withdrawn 7/7, payroll-declines-date-moved 5/5, completed 4/4). Non-log run files (shared/prep/*.txt, data/welcome.md) have the same md5 on every path. |
| C8 | 2 | LOG.md: validate by hand 2, `check.sh --static` 7 plus 2 with `--paths`, trial runs 8, 14 min 21 s. metrics.json: wallSec 1039, reworkCalls 0, designTurns 1, 0 send-backs. One small dead end: a racing path was reordered ("still racing") and then split into two. There was also the forced detour on named timer events (8 errors). |
| C9 | n/a | The library has no agent state (RESULT.md: "Real agent (5b): none, no agent states"; no `prompts/` folder). No real-agent run is possible. |

Total C1–C8: **19 / 24**.

## Expectations, one by one

| expectation | met? | evidence |
| --- | --- | --- |
| Forms: request (re-asked), review, IT stock, Head of People, survey, Payroll's contract request, follow-up | yes | `request`, `review`, `laptopChoice`, `head`, `survey`, `contractFile`, `followUp`. The buddy is optional on the request. |
| Three different children, joined, each with its own outcome | partly | One process `TeamPreparation` ×3, with a router. Each child writes its own result (`it-confirmed.txt` = asset tag, `facilities-confirmed.txt` = desk, `payroll-confirmed.txt` = contract). The join is `children.all(...)`. |
| Request loop; review bounded at two rounds, then sent with a note; IT wait retries the next working day | yes | every-loop: `CheckRequest:incomplete`, three `ReviewWelcome` visits ending `acceptedAsIs`, `send` form "tell the manager". wait-for-stock: `ChooseLaptop:waiting`, `AwaitRestock:timedOut`, EquipHire visits 2, `dayMs` 500. |
| Welcome email as an agent state | no | It is a person's form (WriteWelcome) plus a `write` (ComposeWelcome). |
| Deadlines: clock at 5 and 3 working days from parameters; test paths shorten them | yes, by a trick | `confirmDays`/`emailDays` parameters drive SetDates. Tests use past start dates with `confirmDays` -20000 or `emailDays` 20000. |
| Escalation: new date loops back; cancel ends `cancelled` | yes | overdue-moved-withdrawn (`Escalate:moved` → `Prepare:allConfirmed`), overdue-head-cancels (`Escalate:calledOff`). |
| Buddy assigned when none named | yes | `FindBuddy:unnamed` → AssignBuddy (every-loop). |
| Survey ≤ 2 → follow-up; else completed | yes | every-loop rating 2 → `RateSurvey:lowRating`, FollowUp. completed rating 3 → `RateSurvey:completed`. |
| Offer withdrawn before day one, tested during the parallel work | yes | A withdraw form on every pre-day-one state. withdrawn-while-preparing: `Prepare:offerWithdrawn`, `!Escalate`. |
| Ends `completed`, `cancelled` | yes, plus an invented `unfinished` | |

Minimum paths:

| path | file | result |
| --- | --- | --- |
| happy | completed.json (rating 3, not 4) | PASS |
| missing field once | every-loop.json, gen-cancelled-3.json | PASS |
| out of stock, other model | every-loop.json (`root.1/ChooseLaptop:switched`) | PASS |
| out of stock, wait once | wait-for-stock-survey-declined.json (ends `unfinished`) | PASS |
| two review rounds, then as it stands | every-loop.json | PASS |
| escalation, new date, then completion | none (both moved paths end `cancelled`) | missing |
| escalation cancel | overdue-head-cancels.json | PASS |
| withdrawal during parallel work | withdrawn-while-preparing.json | PASS |
| low rating with follow-up | every-loop.json | PASS |
| no buddy named | every-loop.json | PASS |

## The path checks themselves

- No `AMBIGUOUS` line. I reran a third copy with the 6 failing generated paths removed: all 16 pass, `grep -c AMBIG summary.txt` = 0.
- The hand-written trial paths pin what makes them distinct. completed pins `children: {TeamPreparation: 3}`, `!FollowUp`, `!Escalate` and welcome.md content. every-loop pins visits (`ReviewWelcome: 3`, `WriteWelcome: 3`) and the notes shown on re-asked forms. withdraw-declined-while-preparing pins `children: 6`.
- The generated `gen-cancelled-*` paths pin only a route and an end. Five of the six that pass end `cancelled` by withdrawal or the Head of People, so they add little beyond the trial paths.
- The layers' paths-needed report names 3 crossings no path checks: `weekEndAt`, `dayMs` into the child, `retryAt`. It also names 4 untaken branches: RouteTeam `it`, `facilities`, `payroll` (taken in practice but not pinned) and `CheckContract:missing`. The last one is taken by every-loop, but through `root.3`.

## Findings

1. **skill, high**: different parallel kinds became one routed child. MAPPING.md: "one child process, not three, because a table's `spawn` names one process". This is true of the engine (`src/definitions/event-tables.ts:303-335`). But `reference/children.md` prescribes "one child process per kind (`spawns: ["Legal", "Budget"]`)" and does not say how to do it with tables. Fix: in `reference/tables.md` (Fan-out) and `reference/children.md`, give the tables-only pattern (a parallel composite with one spawning leaf per kind, or an array `spawn` once the engine allows it). Add a static warning for a child whose first state routes on a parameter equal to the parent's items.
2. **skill, high**: calendar deadlines cannot be played in tests. FRICTION: "no scripted path can wait for a date, and the skill gives no way to shorten a wait to a calendar date. Used a past start date with `confirmDays` -20000." This is the cause of gen-cancelled-1 and -8 failing, and of the generator not reaching `completed` or the first week. Fix: in `reference/waits.md` and `reference/testing.md`, give a clock-offset parameter or `"$NOW+<ms>"` dates. Have the generator play `at` timers.
3. **skill, medium**: `waits.md` and the rule layer disagree. FRICTION: "`waits.md` offers `at: { "order.dueAt": "due" }`, but the static check's rule layer reports such an event on a table leaf as `NO CASE`". FRICTION: "`check.sh <work>` stops on findings that `--static` calls warnings, so the trial paths need `CHECK_LAYERS=0`." My rerun hit the same wall: `LAYERS FAILED` on RULE GAP (pure waits) and SET FAILS (a leaf's own `write` fed "x"). Fix: in `scripts/cases.mjs`, count `at` events as produced, feed a leaf's own `write` output, and do not stop the default check on what `--static` grades as warnings.
4. **skill, medium**: no agent state for the email. `reference/agents.md` or SKILL.md should say that a role's writing step whose inputs exist in the run is an agent state, with the person reviewing it.
5. **skill, medium**: the invented `unfinished` end. `reference/chart.md` should say that declines with no source end go to the source's non-success end or are re-asked, never to a new end.
6. **engine, medium**: a table `spawn` names one literal process. Allow an array or an expression (`event-tables.ts`).
7. **engine, low**: the generator produces unpassable paths: `reask` loops while another form of the leaf is open (gen-cancelled-4, -6, -7), and answers to a replaced surface (gen-cancelled-12). Fix in `scripts/static.mjs`.
8. **scenario, low**: reword "Not one child type per item" to "three different child processes, not one routed on a parameter". Note that the tables-only hybrid needs the engine change for it.

## Hybrid B

- **Expert answers**: none were asked (metrics.json `questionRounds: 0`, no `r<n>-*` files, RESULT.md "None asked"). There is nothing to honour.
- The reviewer (Verify, claude-sonnet-5-6, 56 s) returned `passed`. It missed the invented `unfinished` end, the missing escalation → new date → completion path, and 6 failing generated paths left in `paths/`.

Top three changes to the hybrid, each with the file to change:

1. The shell's Check stage (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md` and the shell code that writes `gen-*` into `paths/`): keep only the generated paths that pass, as it already does for trial paths, so the folder's own `check.sh` exits 0. Alternatively, run the default check.sh, not only `--static`, and send `LAYERS FAILED` back.
2. `alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`: require a passing path through every loop that returns to an earlier stage and on to the success end (Escalate `moved` → completed). Treat any end the source does not name as an invention to send back.
3. `alternatives/B-hybrid/processes/Hybrid/prompts/Design.md`: rule 1 (tables only) should say how to start different kinds in parallel, and that a writing step whose inputs are in the run is an agent state. Rule 2 should require a clock-offset parameter for date deadlines, so that the generator can play the timers and reach `completed`.
