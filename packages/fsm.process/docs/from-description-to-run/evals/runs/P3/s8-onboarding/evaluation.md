# Evaluation: P3 (compiler, extended model) / s8-onboarding

Total **19 / 24**. C9 does not apply: the process has no agent states.

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. "Probes" are the evaluator's own paths, run in separate copies. They earn no C2 credit and are not in this folder. The evaluator read D3's evaluation of this scenario before scoring, so the two are not independent.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate` and `validate --strict`: `valid: Onboarding, Preparation`, no warnings. `build` succeeds. |
| C2 | 2 | 8 of the 10 minimum paths are covered and pass (table below). All 46 session paths pass on both copies. |
| C3 | 1 | Two omissions: the source's waits, and a withdrawal that cancels at any point. Every other stage, person and decision is in the chart. |
| C4 | 2 | People, decisions, spawn and join, the confirmation deadline and the results handed up are right. The other waits are not timers, and one child type does three different jobs. |
| C5 | 2 | Descriptions are imperatives. Several outcomes and events are weak (below). |
| C6 | 3 | No trigger code, only CEL tables. Spawn keys carry the visit, `changeRounds` stops at 2, and every other loop has a person in it. One date error for Sunday starts (below). |
| C7 | 3 | Ends, routes, visits, variables and children are identical across the copies for all 46 paths, and so are all 174 Markdown files the runs left. |
| C8 | 3 | 3 validate attempts, 3 check runs, 679 s of machine time (658 s without the expert), $2.10, no dead end. The writer did drop its send-date calculation when the check rejected its date functions. |
| C9 | n/a | No agent states: no real-agent run, no tier or effort to list, and no "Where this state sits" section to quote. |

## C2: the minimum paths

| Expected | Path | Result |
| --- | --- | --- |
| happy, rating 4 | `complete` | pass |
| missing field, then complete | `check-request-incomplete-arm-1` to `-3` | pass |
| out of stock, other model | `preparation-confirmed` (twice round) | pass |
| out of stock, wait | `preparation-confirmed-2` (twice round) | pass, though nothing waits |
| two email rounds, then sent as it stands | `change-rounds-bound` | pass; manager-notice.md is written |
| escalation, new date, completion | none, dropped by the generator | **missing** (probe passes) |
| escalation, cancel | none, dropped by the generator | **missing** (probe passes) |
| withdrawal during parallel work | `why-missing-withdrawal-told` | pass, once the other two teams answer |
| low rating, follow-up | `follow-up-follow-up-arranged` | pass |
| no buddy named | `assign-buddy-assigned` | pass |

### Probes

| Probe | Result |
| --- | --- |
| start date tomorrow, date moved | `complete`; three children expire, three new ones confirm |
| start date tomorrow, cancelled | `cancelled` |
| two teams confirm, IT expires, date moved (deadline patched in the copy to 25 s ahead) | `complete` with 4 children: only IT is asked again, and date-notice.md names Facilities and Payroll |
| no contract attached | `complete` through AskContract |
| laptop choice missing | `complete` after one return |
| rating 2, follow-up held | `complete` |
| IT declines as withdrawn, the other teams silent | **NOT ENDED**: `form prepareDesk … is open`, `form registerContract … is open` |

The chart is right on both missing escalation routes. The gap is in path generation.

### Do the checks tell paths apart?

- The 46 paths hold only 25 distinct sets of answers. 13 `request-requested-*` files are byte-identical to `complete.json`, and 7 `complete-request-completed-*-else` files are identical to each other.
- MAPPING.md is wrong about them. `request-requested-buddy-else` should cover a request with no buddy; it sends "Tom Weiss".
- `check.sh` prints `AMBIGUOUS` for `preparation-confirmed-3` and `-4`. Both play the answers of `complete`, whose three children already take those branches.
- The distinct paths do pin their routes, visits, forms, variables and files. Nothing pins what the children return: no path checks the asset tag, the desk number or the switched model (11 `NEEDED` lines).

## C3: omissions

- **Waits.** `PickLaptop:waitChosen` reopens OrderLaptop at once. Send, Meet and Survey open as soon as the step before is done. Declared as departures.
- **Withdrawal.** During the parallel work it waits for every team to answer or expire (last probe). The Head of People's form does not offer it, though they can cancel. Declared as a departure.

Not penalised: Remind, ReplaceBuddy and completing with a closing note follow the expert's recorded answers. TellTeams carries the answer that confirmed teams are told the new date.

## C4: primitives and hierarchy

- `Welcome` is a real phase: description, outcome, and outputs `welcome.md` and `changes`, both written by its leaves. The root declares `welcome.md`, `rating`, `comment` and `closingNote`.
- The root still has 19 states side by side. The request, the preparation with its escalation, and the first week are stages of the source without a composite.
- The confirmation deadline is an `at` timer on all five team forms, computed from `confirmDays`.
- One `Preparation` process routes on `owner` and ends `confirmed` for all three teams. The expectations ask for three children with their own outcomes.
- Writing the email is a person's form plus a composed file. That fits "People Ops writes", but MAPPING.md does not say why no agent drafts it.

## C5: goals and events

- Outcomes that state a route, not a fact: `WhyMissing` ("goes to People Ops to report"), `Contract`, `Buddy`, `Rating`, `Owner` ("The owner's own step is next").
- One event, several facts: FollowUp sends `complete` both when the follow-up is held and when it is given up.
- Withdrawal describes its decline as "People Ops reported the offer withdrawn". Its one option and its decline both cancel, so a mistaken decline upstream cannot be undone.
- The second orderLaptop form has no note about the next working day, although the departure promises one.

## C6: the Sunday deadline

The `confirmBy` formula was compared with a day-by-day count for every start date from 2026 to 2031. It differs only for Sundays, by one working day: 2030-03-03 gives 2030-02-26, not 2030-02-25.

## What the model could not express

| Source | What the library does |
| --- | --- |
| IT "tries again the next working day" | asks again at once (departure) |
| the email goes out three working days before; day one; end of the week | forms name the day and open early (departure) |
| cancelled "at any point before day one" | declines, collected when the join ends (departure) |
| the buddy named in the request | addressed to the role `buddy`, named in the message (departure) |
| three teams with different jobs and results | one child process with a decision on `owner` (not declared) |

## Top three changes

1. **Generate the paths behind a passed deadline**: `alternatives/D-compiler/compiler/artifacts.ts`. Would cover both missing paths (C2 to 3).
2. **Add a `wait` step**: `alternatives/D-compiler/model.schema.json`, with `compiler/chart.ts` and `writer/GUIDE.md` (C3, C4).
3. **Add a process-level cancel**: the same schema and `compiler/chart.ts` (C3).

## Findings

1. **skill, high.** D compiler, path generation: both escalation paths are dropped (`tell-teams-teams-told`, `escalate-cancelled`: "WhyMissing sends withdrawalTold, not late"). For a missed join the generator always takes the child's cheapest end outside the join, a decline (cost 3), over the deadline (cost 4), and it cannot make a deadline pass when its time comes from a parent cell. No path in the folder reaches Escalate, TellTeams or any `unconfirmed` end, yet the check prints `check: ok`. The evaluator's three escalation probes pass.
   Fix: alternatives/D-compiler/compiler/artifacts.ts, the `missing` branch (line 347 on): try each child end outside the join, and keep the one with which the parent's next decision goes the route's way. For a deadline fed by a parent cell, take the inputs that put it in the past from an example on the spawn's `missing`, and leave that form unanswered.
2. **skill, high.** The model has no wait step. IT's retry "the next working day", sending three working days before the start, day one and the end of the week are only words in forms that open at once. The checker raised `ASK wait-untimed` for Send and Survey (logs/p/findings-p3.txt); the writer could only record departures.
   Fix: alternatives/D-compiler/model.schema.json, compiler/chart.ts and writer/GUIDE.md: add a `wait` step (`after` or `at` a cell, scaled by a parameter in tests) compiled to the engine's timers, which `deadline` already uses.
3. **skill, high.** A withdrawal does not cancel the run at any point. In the probe, IT declines as withdrawn and the run stays at Prepare with the Facilities and Payroll forms open (NOT ENDED). The checker raised `ASK cancel-anytime` over 13 waiting steps, and nothing could settle it.
   Fix: alternatives/D-compiler/model.schema.json and compiler/chart.ts: add a process-level cancel (role, event, end, until which step) compiled to a notice form open beside the steps and a transition at their parent; stop the join as soon as one child ends `withdrawn`.
4. **skill, medium.** 21 of the 46 paths repeat another path's answers: 13 `request-requested-*` files are byte-identical to `complete.json`, 7 `complete-request-completed-*-else` files are identical to each other, and `preparation-confirmed-3` and `-4` play the answers of `complete`. MAPPING.md still claims each covers its own side of a condition; `request-requested-buddy-else` sends buddy "Tom Weiss".
   Fix: alternatives/D-compiler/compiler/artifacts.ts: `patchOf` skips `$absent` (`continue`), so the default answer keeps the field; delete the field in `formAnswers` instead. Drop any generated path whose parameters, answers and stand-in rows equal a kept one's.
5. **skill, medium.** Every decline before the buddy step is read as a withdrawn offer, and the Withdrawal form cannot say otherwise: its one option and its decline both send `cancelled`. A mistaken decline by the manager or a team cancels the onboarding.
   Fix: alternatives/D-compiler/writer/GUIDE.md: a decline is not a claim of fact; give the fact its own answer, and give a confirming form a way back. compiler/completeness.ts: flag a form whose every answer reaches the same end.
6. **skill, medium.** The departure says IT is asked again "with a note to try the next working day", but the reopened orderLaptop form carries no such note: `stockNote` is read by OrderLaptop and never shown, and the send-back reason is only in the instance's log.
   Fix: alternatives/D-compiler/compiler/completeness.ts, rule `reopen-why`: an event's `reason` does not satisfy it for a form; require the message to show a cell the loop wrote.
7. **skill, medium.** Payroll's request for the contract (`Contract:notAttached`, AskContract) has no path: `preparation-confirmed-5: no item's parameters take Preparation that way`. The evaluator's probe with an empty contract passes.
   Fix: alternatives/D-compiler/compiler/artifacts.ts: when a child's decision reads a parameter fed by a parent cell, patch the parent's answer with that decision's example.
8. **skill, medium.** IT, Facilities and Payroll share one child process that routes on `owner` and has one `confirmed` end. The result is free text (`Desk number: 4B-12`), so no path checks the asset tag, the desk number or the switched laptop model; the session's own check lists 11 NEEDED crossings.
   Fix: alternatives/D-compiler/model.schema.json and writer/GUIDE.md: let one spawn name a process per item, and make parallel jobs of different kinds separate children. compiler/simulate.ts: simulate the children's shared writes so welcome.md's desk line is checked.
9. **skill, low.** The deadline is a working day late when the start date is a Sunday (2030-03-03 gives 2030-02-26, not 2030-02-25). It is right for every other weekday from 2026 to 2031.
   Fix: alternatives/D-compiler: give the model a tested working-day function instead of a formula each writer derives in CEL.
10. **skill, low.** RESULT.md opens `Unverified` while LOG.md says `check: ok`.
   Fix: alternatives/D-compiler/compiler/compile.ts (--report) and check.sh: derive both verdicts from one rule.
11. **scenario, low.** The evaluator's brief says logs are in `logs/d/`; this run has them in `logs/p/`. LOG.md also names `prototypes/p34/p34.sh`, which is not in the checkout.
   Fix: Point the evaluator's prompt at `logs/p/` for P3 and P4, and commit the driver.

There are no `FRICTION:` lines: LOG.md is the driver's. The nearest evidence is the writer's closing note in `logs/p/p3fix-transcript.txt`: "Some routes were not run end to end. These are the escalation to the Head of People (move or cancel), the notice of the new date, and Payroll asking for a missing contract."
