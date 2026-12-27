# Evaluation: s8-onboarding, f5 (Formalize3 compiler)

Total: **20 / 24**. C9: **not applicable** (no agent states). The main flow is right and every expected route has a path. The points lost are for untested real timers, one departure that was avoidable, a team child that serves three teams at once, and a few outcomes that are not always true.

I reran everything on fresh copies `a` and `b` with a frozen copy of the skill's scripts. Because the library waits until dates in March 2027, the paths ran in the copies `formalize3/compiler/short.ts` makes, as `RESULT.md` says to. I also ran `check.sh` on the delivered folder, unchanged.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate --strict`: `valid: Onboarding, TeamPreparation`, no warning. Every copy: `validate: ok; build: ok`, `routes: ok`, `cases: ok`. The rules layer (not `validate`) warns that no generated case reaches `HeadDecides: moved`; the paths do take it. |
| C2 | 2 | Short-timer copies: 43 of 43 PASS on both, and all 10 expected paths are covered (table below). Delivered folder: only 15 of 43 PASS, all ending `cancelled`; 28 are NOT ENDED at a wait. Of the 10 expected paths only the withdrawal ends there. No parameter shortens the waits: the test copies delete `at` and `after` from the charts, so the real timers are never tested. |
| C3 | 2 | All stages, people, decisions and ends are present. One omission: IT retries after `1d`, not the next working day (`TeamPreparation/process.fsm.json:559`). It is declared as a departure, but its reason is wrong (see "What the model could not express"). `TellNewDate` and `WaitForDeadline` come from the expert's answers, not from invention. |
| C4 | 2 | People are `asks`, data decisions are CEL tables, the join and results through shared data work. Faults: one child type with a `RouteTeam` switch instead of three children; a laptop switch is lost on a retry; a withdrawal offer is lost once declined. Details below. |
| C5 | 2 | Descriptions are imperatives. Not always true: `Laptop`'s outcome "confirmation holds the laptop's asset tag" (`:198`) and `Contract`'s "confirmation says the contract is registered", although both also leave with `itCannot`, `payrollCannot` or `unconfirmed`. `Preparation`'s (`Onboarding/process.fsm.json:1016`) does not cover a withdrawal. 11 rules say only "The onboarding was cancelled.", without who declined what. |
| C6 | 3 | CEL tables only, no imports. One event per rule, spawn keys fixed per visit, handlers write whole files. The change loop is bounded at 2; every other loop has a person or a deadline in it. |
| C7 | 3 | All 43 `*.trace.json` are byte-identical between `a` and `b`, children and files included. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile` (the second after the expert's answers), 1 `Check`, no fix round, no dead end. 419 s machine time, 2 agent calls, $1.411. |
| C9 | n/a | No agent states. |

### Expected paths (short-timer copies)

| Expected | Path |
| --- | --- |
| happy, rating 4 | `completed` |
| missing field once, then complete | `check-request-incomplete-arm-4` |
| out of stock, other model | `team-preparation-choose-laptop-switched-twice`, `…-not-chosen-twice` |
| out of stock, wait once | `team-preparation-choose-laptop-waiting` |
| two rounds, then sent as it stands | `change-rounds-bound` |
| escalation, new date, completed | `tell-new-date-date-told-once` |
| escalation, cancel | `head-decides-cancelled` |
| withdrawal during parallel work | `prepare-teams-cancelled` (all three children cancelled, by `inspect`) |
| low rating with follow-up | `follow-up-not-held` (rating 2, declined twice, then held) |
| no buddy named | `assign-buddy-assigned` |

### Other expectations

- The start date's times are right: for 2027-03-17, `confirmBy` is 10 March, `sendAt` 12 March and `weekEndAt` 19 March.
- The welcome email is a People Ops form, not an agent. The source says People Ops writes it, so this is acceptable, but `MAPPING.md` does not say why.
- A withdrawal is offered as its own form in the steps before day one that People Ops does not own. In People Ops' own steps, declining the form cancels.

## C4 in detail

**Hierarchy.** `Request`, `Preparation`, `WelcomeEmail` and `Feedback` are real phases, each with a description, an outcome and declared outputs that their leaves write. So are `Laptop` and `Contract` in the child. Eight steps, from `TellManager` to `WaitForWeekEnd`, sit directly under the root; the source's "First week" stage has no phase of its own.

**Agent states.** None, so there is no tier or effort to list and no "Where this state sits" section to quote.

**Defects, each run as an extra path or read from the chart:**

1. **A switched laptop is forgotten.** I answered out of stock, "take the other model", then "cannot confirm", and the Head of People moved the date. The first child asks for "a Mac laptop", then "a Linux laptop"; the new child asks for "a Mac laptop" again. The spawn passes the request's `vars.laptop` (`Onboarding/process.fsm.json:1423`), and the switch never leaves the child.
2. **A withdrawal declined once cannot be made later in that step.** In `PrepareTeams` I declined the withdrawal form, then tried to use it. The run stayed at `PrepareTeams` with the three team forms open and no withdrawal form. The longest pre-start step then has no cancel, though the source allows it "at any point before day one". The compiler does this on purpose: `chart.ts` `offeredAgain` leaves spawns out.
3. **The escalation can be up to a day late.** `WaitForStock` has only `after: 1d`. If the wait starts just before `confirmBy`, the join waits for it (read from the chart, not run).
4. **A weekend start date is accepted.** The form says "a working day", but the rule checks only the date's format (read from the chart).

## Do the path checks tell anything?

Routes, visits, variables and files separate most paths. `check.sh` reports two as `AMBIGUOUS`: `cancelled` (its checks also pass on `fill-request-cancelled-asked-again`) and `completed` (they also pass on four child-loop paths). `cancelled` and `fill-request-cancelled` take the same route.

I put four faults in one copy and ran its 38 paths that no deadline ends. **All 38 PASS**, and the layers report nothing new:

| Planted fault | Caught? |
| --- | --- |
| the spawn always passes `laptopChoice: "Linux"` | no; `check.sh` prints `NEEDED … parameter laptopChoice … no path checks it`, and the driver still says `check: ok` |
| `followUpRating` default 2 made 3 | no (paths rate 2 and 4 only) |
| `WaitToSend` waits for `startAt` instead of `sendAt` | no (the test copy removes the timer) |
| `WaitForStock` waits 9 days instead of 1 | no (same reason) |

Every generated path passes a contract file, so "not attached" is never tested: the `attach-contract` paths have Payroll report a missing contract that is attached. My own path without the file ends `completed` and the form shows "not attached", so the process itself is right.

## What the model could not express

Declared departures:

- **IT tries again the next working day.** The stated reason is that no expression reads the current day. The engine does offer `state.enteredAt` to event tables (`src/definitions/event-tables.ts:1356`), so `ChooseLaptop` could set a `retryAt` for a `wait.at`. The writer's guide does not list it, and the skill's `cases.mjs:32` flags it as `IMPURE`.
- **Public holidays** count as working days. The source names no calendar, so this is fair.
- **The buddy, manager and new hire are roles**, not the persons the request names.

Not declared:

- **Three different children spawned together.** A `spawn` names one `process`, so the model needs one child that routes by team, and IT's child carries Payroll's parameters.
- **A cancel that stays open beside running children** after it was once declined.

## Findings

No session log with `FRICTION:` lines exists. The nearest evidence is quoted from `MAPPING.md` and `check.sh`.

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill | high | The real timers are never tested: wrong wait targets and lengths pass every path, and 28 of 43 paths do not end on the delivered library. | `formalize3/compiler/short.ts`: keep each timer and shorten the time it reads; `formalize3/compiler/artifacts.ts`: check each wait's target and length. |
| skill | high | A withdrawal declined once during the parallel work cannot be made again. | `formalize3/compiler/chart.ts` (`offeredAgain`): offer it again in a spawn step without restarting the children. If the engine cannot, report it as a departure. |
| skill | medium | One spawn takes one child process, so three teams become one child with a `RouteTeam` switch. | `formalize3/model.schema.json` (`spawn`) and `formalize3/compiler/children.ts`: allow a list of children, each with its process and parameters. |
| skill | medium | "Next working day" became "after 1d" because the guide does not offer the entry time. | `formalize3/writer/GUIDE.md`: list `state.enteredAt` with a next-working-day example; `scripts/cases.mjs`: allow it in `set`. |
| skill | medium | A choice changed inside a child is lost when the parent spawns it again. | `formalize3/writer/GUIDE.md` (spawn): hand back a changed parameter on every end; `formalize3/compiler/completeness.ts`: report a child cell set from a parameter, changed, and not exported when the parent can respawn. |
| skill | medium | `NEEDED` lines are printed and then ignored: `check: ok` although nothing checks `laptopChoice` or `contractFile`. | `formalize3/compiler/artifacts.ts`: pin the parameters a child's form shows, and generate a path with an optional parameter left out. |
| skill | low | The value of a threshold parameter is not pinned. | `formalize3/writer/GUIDE.md` (decision): also ask for an example just past the threshold (3 here). |
| skill | low | Outcomes of `Laptop` and `Contract` state only the success. | `formalize3/writer/GUIDE.md` (phases): an outcome must hold on every event that leaves the phase. |
| scenario | low | The expectations ask for waits shortened "by a parameter"; the compiler shortens them in a copy. | `expectations.md`: say whether a test copy counts. |

## Top three changes that would have raised the score

1. **C2:** `formalize3/compiler/short.ts`: test the real timers with shortened times instead of removing them.
2. **C4:** `formalize3/model.schema.json`, with `compiler/children.ts`: let one spawn start different child processes.
3. **C3:** `formalize3/writer/GUIDE.md`: offer `state.enteredAt`, so "the next working day" can be written.
