# Evaluation: s8-onboarding, run r1 (Formalize3)

**Total 19 / 24.** C9 does not apply: the process has no agent states.

The library works. On copies with shortened timers all 45 generated paths pass, twice, with identical traces. The main gap is in what the paths test: none lets a team's five-working-day deadline pass, which is the source's own trigger for the escalation. The deadline itself works when probed.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | Both processes are `valid:` and build. One warning, D5 on `TeamPreparation/LaptopStage`; the rubric gives 2 for warnings only. |
| C2 | 2 | All ten minimum paths of the expectations exist and pass. The escalation paths start from IT declining (`OrderLaptop:itDeclined`), never from the deadline, which the expectations ask to test. |
| C3 | 2 | Every stage, person and parallel group is in the chart. "Tries again the next working day" is a plain `1d` wait, declared as a departure. The steps beyond the source (undoing the work, People Ops taking over, the end `notCompleted`) come from the expert's answers. |
| C4 | 2 | People are forms, decisions are rules, waits are timers, and children hand results back through shared files. The three teams are one child type routed by `owner`, where the expectations ask for three different children. |
| C5 | 2 | Descriptions are imperatives and most outcomes can be checked. `BuddyStage`'s outcome is false on one route, and `kept/facilities.md` holds the contract file. |
| C6 | 3 | Rules are pure CEL tables (24,681 generated cases, no finding), spawn keys are fixed per visit, loops without a bound pass through a person, and no code is imported. |
| C7 | 3 | 45 of 45 traces are identical between two fresh copies: ends, routes, child counts, files and variables. |
| C8 | 3 | Two compiles, one check, no dead end. 464 s of machine time without the expert's wait, $2.01, two agent calls, one question round. |

## How it was rerun

- The scripts were a frozen copy, on two fresh copies of the folder.
- **As delivered**, the paths cannot end under the skill's `check.sh`, because their dates are in 2027 and the timers are real. In copy `a`, 6 paths passed in the batch run and 39 were left waiting. I stopped that run at 580 s, before every one of the 39 had been retried on its own. `RESULT.md` says to expect this.
- **With shortened timers** (`formalize3/compiler/short.ts <work> <copy> waits`), 45 of 45 pass in both copies, in 28 s each. No `AMBIGUOUS` line.
- Compiling `model.json` again gives the same `processes/` and `paths/`, so nothing was edited by hand.

## Probes of my own

| Probe | Result |
| --- | --- |
| Facilities stays silent, the deadline passes, the date is moved | Ends `completed`. Only Facilities is asked again (4 children). |
| The deadline passes, the Head of People cancels | Ends `cancelled` |
| The manager picks the other laptop, then the deadline passes and the date moves | IT is asked for the Linux model on the second start |
| A start date two days away, on the unmodified library | Escalates at once |
| Offer withdrawn during the parallel work, while writing the email, and during its review | Ends `cancelled`. In the parallel case the open team forms are withdrawn. |
| "Complete" while the role is missing | The form is asked again |
| Start date 2027-02-31 | **Accepted** as 3 March |
| Start date in 2020 | **Accepted**; it escalates at once |
| The buddy does not come and no other is assigned | `buddy` still names the person who did not come |

The working-day arithmetic matches a calendar for every start date from 2026 to mid-2032 (4,692 checks).

## Expectations

| Expected | Met |
| --- | --- |
| Request asked until complete, buddy optional | yes |
| Email review, two rounds, then sent as it stands and the manager told | yes |
| Out of stock: other model or wait | yes, but the wait is one day, not one working day |
| Three different children, joined | partly: one child type with an owner |
| Welcome email as an agent state | no: a People Ops form, and `MAPPING.md` gives no reason |
| Escalation at the deadline, dates from parameters | modelled, not tested by a generated path |
| New date loops back, cancel ends `cancelled` | yes |
| Buddy assigned when none is named; low rating leads to a follow-up | yes |
| Withdrawal at any point before day one | yes, one form on each waiting step |

## Hierarchy and agent states

The five phases of `Onboarding` follow the source's stages, each with a description, an outcome and declared outputs. `LaptopStage` is the D5 warning: it groups a loop but shares no cell. The two wait-and-send pairs and `TellManager` stand outside any phase.

There are no agent states, so there is no tier, effort or prompt context to judge or quote.

## The path checks

The paths pin routes, visits, form texts, files and variables, and none is ambiguous. Three weaknesses:

- `tell-new-hire-new-hire-notice-put-off-later-2` and `-3` are described as putting the notice off twice. Their route sends `newHireTold` instead.
- Many paths differ little. `as-given` and `completed` differ only in the rating.
- `check.sh` prints `BRANCH` lines saying no path takes the Facilities, Payroll and contract branches. The traces show the paths do take them.

## What the model could not express

- **Next working day.** A wait takes a duration or a computed time, and no expression reads today's date.
- **A form for one person.** The buddy, new hire and manager are addressed as roles.
- **Different children in one parallel step.** A spawn names one process. The writer did not list this as a departure.
- **A start date that is already past.** No expression reads today's date, so it cannot be refused.

## Three changes that would have raised the score

1. **`formalize3/writer/GUIDE.md`**, with a check in `compiler/completeness.ts`: date fields have `format: "date"`. On a scratch model this one change produced five deadline paths, all passing, and 31 February was asked again. (C2)
2. **`formalize3/model.schema.json`**, with `compiler/chart.ts` and `compiler/children.ts`: let a spawn start different processes in one step. (C4)
3. **`formalize3/model.schema.json`**, with `compiler/chart.ts` and `compiler/short.ts`: a wait in working days. (C3)

Beside these, `compiler/simulate.ts` should raise a finding when every path through a deadline is dropped. Here it was only a note, so the run ended `check: ok`.

All findings, with their fixes, are in `evaluation.json`. The folder has no `FRICTION:` lines to quote, since no session log of the skill's kind exists.
