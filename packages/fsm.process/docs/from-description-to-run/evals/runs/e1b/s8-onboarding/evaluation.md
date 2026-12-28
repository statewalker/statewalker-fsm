# Evaluation: s8-onboarding, run e1b (Formalize3)

Total **21 / 24**. C9: not applicable (every worker is a person; the process has no agent state, prompt or tier).

**How it was rerun.** Two fresh copies (`a`, then `b`), with a frozen copy of the skill's scripts.

- **As shipped**, `check.sh <copy>` (`CHECK_LIMIT=15`) gives 17 `PASS`, 33 `NOT ENDED`, 0 `FAIL` on each copy: the library keeps its real 2027 dates, so those paths wait on the clock. `RESULT.md` ("Shortened timers") says so. A first run at the default limit was stopped by the evaluator after about two minutes, for the same reason.
- **With shortened timers** (`formalize3/compiler/short.ts <copy> <out> waits|deadlines`, then the frozen `check.sh`), all 50 paths pass on each copy: 39 `waits`, 11 `deadlines`. C2 and C7 rest on these runs.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate --strict`: `valid: Onboarding, TeamPreparation`, no warning; `build` succeeds. |
| C2 | 3 | All 10 minimum paths are covered and end as expected (table below). |
| C3 | 2 | Every stage, person, decision, wait and team is in the chart; assumptions and departures are declared. Lost: a withdrawal "at any point before day one" is not always possible (finding 1). |
| C4 | 2 | People are forms, data decisions are tables, waits are timers, results return through shared data. Lost: three different teams are one child type (finding 3). |
| C5 | 2 | Imperative descriptions, outcomes that mostly name cells. Lost: false event facts on declines (finding 2), and one outcome that is raw CEL (finding 5). |
| C6 | 3 | Event tables only, no handler code. Spawn keys are fixed per item and visit (`"team-preparation-" + item + "-v" + state.visit`), confirmed teams are skipped (`skipIf`, `process.fsm.json:1238`). The email loop stops at 2, and the late review carries the count on. The day count and the 5- and 3-working-day tables match an independent calculation on 800 consecutive dates. |
| C7 | 3 | 50 traces (end, steps, visits, children, files, vars, forms) compared between `a` and `b`: 0 differences. |
| C8 | 3 | `LOG.md`: 3 `Compile`, 2 `Check`, 3 writer calls, 580 s of machine time without the expert's wait, $2.439. No dead end. |

## Expectations

| Expected | Path |
| --- | --- |
| Happy path, rating 4 | `completed`, `as-given` |
| Missing field once, then complete | `complete-request-resubmitted-once` |
| Out of stock, other model | `team-preparation-order-laptop-out-of-stock` |
| Out of stock, wait once | `team-preparation-choose-laptop-wait-chosen` |
| Two rounds of changes, then sent as it stands | `change-rounds-bound` (the manager's notice is written) |
| Escalation, new date, completion | `decide-escalation-date-moved-once`; four `…-deadline-passed-late-elsewhere` paths by the deadline |
| Escalation, cancel | `decide-escalation-head-cancelled` |
| Withdrawal during the parallel work | `prepare-teams-cancelled` (before any team confirms) |
| Low rating with follow-up | `settle-follow-up-taken-up-again`, only after two refusals of the follow-up |
| No buddy named | `assign-buddy-buddy-assigned` |

Not as the expectations describe: one child type for the three teams. Payroll asking for the contract is tested (`fill-request-requested-no-contract`). The welcome email is a form for People Ops, not an agent; the source says People Ops writes it.

## The evaluator's own paths

| Probe | Result |
| --- | --- |
| Withdrawal declined in `PrepareTeams`, then withdrawn | **NOT ENDED**: the withdraw form is gone, only the teams' forms are open |
| Withdrawal declined in `ReviewLateEmail`, then withdrawn | **NOT ENDED**: only `reviewLateEmail` is open |
| Start date 2030-02-31 | accepted; `welcome.md` says "You start on 2030-02-31." |
| Withdrawal with one team already confirmed | `cancelled` |
| Request less than five working days ahead | escalated at once |
| Date moved after the manager picked Linux and the contract was given | only IT and Payroll are asked again, with Linux and the given file |
| Rating 2, follow-up held at the first asking | `completed` |
| Late review: changes asked without text | asked again |

## Hierarchy (C4)

`Intake`, `WelcomeEmail`, `BuddyChoice`, `FirstWeek`, `Laptop` and `Contract` are real phases, each with a description, an outcome and declared outputs its leaves write. `WaitToSend`, `SendEmail`, `CheckSentAsItStands` and `TellManager` stay flat in the root although they are one stage (sending).

There is no agent state, so there is no tier or effort to list and no "Where this state sits" section to quote.

## The path checks

Strong overall: of 50 paths, all pin a route, 49 visits, 47 variables, 46 form texts, 40 files and 40 the child count. Weak spots:

- `cancelled` is `AMBIGUOUS` with `fill-request-cancelled-asked-again`; `cancelled` and `fill-request-cancelled` take the same route.
- `prepare-teams-cancelled` checks nothing about the three children, so it would pass if they were never spawned or never stopped.
- `requestedLaptop` and `attachedContract` are `NEEDED`: no path checks them where they are used. The probe above shows they work.
- The report's `BRANCH … contractMissing` and `late` lines are misleading. The first is taken inside a child (`fill-request-requested-no-contract`), the second by the `deadlines` paths, which are checked separately.

## What the model could not express

Declared departures:

1. Forms go to roles, not to the named buddy, manager or new hire.
2. That an assigned buddy is from the team is asked, not checked.
3. "The next working day" is `1d`, so a Friday wait reopens on Saturday.
4. The end of the working day, for a late email, is 8 hours after the review opens.

Not declared:

- A spawn names one `process` (`model.schema.json`, `$defs.spawn`), so three teams at once must share a child type.
- "Tells the manager" is only a file, `manager-notice.md`; no form or message reaches the manager.

## Findings

This run used commit `e1eb5e0c`. Findings 1, 2 and 4 were checked against the current sources.

1. **High, skill (compiler). A declined withdrawal cannot be recorded later in the same step**, in `PrepareTeams` and `ReviewLateEmail`. `offeredAgain` left out spawns and `after` deadlines. *Already fixed* in `compiler/chart.ts` (115ac522, `declinable: false`): the recompiled model refuses the decline and keeps the offer open. Remaining: a generated path that withdraws after one team has confirmed and checks the children.
2. **High, skill (guide and model). Declining a work form cancels the onboarding.** Declining `ReturnRequest`, `WriteEmail`, `WriteLateEmail`, `SendEmail` or `AssignBuddy` sends "People Ops recorded that the offer was withdrawn.", and the manager declining an email review "gave up the onboarding". No form says so. The guide of this run asked for the first ("The forms of the one who may cancel take it as their decline"). *Already fixed* in `writer/GUIDE.md`, but the compiler still accepts this model unchanged (`write-email-cancelled` passes after recompiling). Fix: a finding in `compiler/completeness.ts`.
3. **Medium, skill (schema). Three different teams are one child type.** `TeamPreparation/PickWork` switches on `owner`; every team carries `laptop`, `contract` and all parameters, and the outcome is generic. Fix: let `spawn` in `model.schema.json` take a list of child processes joined together, and compile it in `compiler/children.ts` and `chart.ts`.
4. **Medium, skill (compiler). Impossible dates are accepted** (2030-02-31). *Already fixed* (2f2c3b5a): the recompiled model asks again.
5. **Low, skill (compiler). `WriteEmailLate`'s outcome is raw CEL**: "startTime holds has(vars.startTime) ? vars.startTime : …" (`process.fsm.json:2497`). Fix: say it in words where `compiler/chart.ts` makes the `…Late` states.
6. **Low, skill (guide). The manager is told by a file nobody is shown.** Fix: `writer/GUIDE.md` should ask for a form's message or a declared departure when a person inside the process must be told.
7. **Low, engine. A path waiting on a real timer is reported as an unanswered withdraw form** ("form withdrawWaitToSend … is open and the path has no answer left"), which hides the cause. Fix: name the armed timer first in `scripts/check.sh`.

`LOG.md` holds no `FRICTION:` lines. The writer's one note is on the shared round counter, which it fixed by a second counter (`lateRounds`).

## Top three changes to raise the score

1. `formalize3/model.schema.json` (with `compiler/children.ts`, `compiler/chart.ts`): several child processes in one spawn (C4).
2. `formalize3/compiler/completeness.ts`: a finding when a declined form goes to the cancel's end or event (C3, C5).
3. `formalize3/compiler/artifacts.ts`: a withdrawal path during the parallel work with one child confirmed and the children checked. It would have exposed the lost withdrawal if it also declined first (C3); that decline is no longer possible.
