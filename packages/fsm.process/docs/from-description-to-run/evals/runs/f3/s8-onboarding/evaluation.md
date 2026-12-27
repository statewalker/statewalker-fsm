# Evaluation: s8-onboarding, f3 (Formalize3)

Not a session of the skill: one writer agent wrote `model.json` and the compiler produced everything else. Reruns used a frozen copy of the skill's scripts, on fresh copies `a` and `b`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate --strict`: `valid: Onboarding, Prepare`, no warning. `check.sh`: `validate: ok; build: ok`, `routes: ok`, `cases: ok (32 table leaves, 9190 cases …)`. |
| C2 | 2 | All ten expected paths exist and pass, but only in the compiler's shortened-timer copies. Two gaps: the delivered folder does not rerun as it is, and `survey-survey-overdue` fails. See "Paths". |
| C3 | 2 | Every stage, person, decision and end is in the chart, and nothing is invented (reminders and the overdue review come from the owner's answers). Two shortfalls. "The next working day" is a flat `1d`, weekends included (declared as a departure). After People Ops declines the withdrawal card once during the parallel work, the offer can no longer be withdrawn there (not declared; see "Probes"). |
| C4 | 2 | People are `asks`, routing is tables, dates are timers computed from the start date, and confirmations reach the parent through `shared/prepared/<team>.md`. But the three different teams are one child type, `Prepare`, with a `RouteTeam` switch on `owner`; the expectations ask for three different children, "not one child type per item". |
| C5 | 2 | Descriptions are imperatives and outcomes are mostly checkable. `notConfirmed` stands for two facts, "The timer reached escalateAt" and "The team did not confirm", and `escalation.md` does not tell the Head of People which. `ReviewEmail` promises "emailVerdict holds what the manager decided", but `reviewOverdue` sets nothing. The reason typed when withdrawing the offer is never kept. |
| C6 | 3 | All rules are CEL, with no imported code. Spawn keys are fixed (`"prepare-" + item + "-v" + state.visit`), and `skipIf` spares confirmed teams. `changeRounds` is counted in an event's `set`, applied once per event, and bounded at 2. Every other loop passes a person. |
| C7 | 3 | The two copies give the same verdict on all 35 paths. All 35 traces are identical (steps, visits, children, files, variables, forms). |
| C8 | 2 | 3 `Compile` (validate attempts), 2 `Check` (check runs), 3 agent calls, 533 s of machine time, $1.894. One dead end: the `Fix` call (31 s, $0.289) and the second `Check` (81 s) left the same path failing, contested as a departure. |

**Total: 19 / 24.** **C9: not applicable** (no agent states).

## Paths

- **As delivered**, `check.sh` on the work folder: 14 of 35 paths pass and 21 are `NOT ENDED`, the same on both copies. Every path expected to end `completed` is among the 21, so only 2 of the 10 expected paths (`escalate-cancelled`, `prepare-teams-cancelled`) pass this way. 19 stop at `WaitToSend`, one at `ReviewEmail` and one at `PrepareTeams` (the one-day stock wait), because the start date is 2030-03-18 and the timers are real. C2 is 2 rather than 1 because the shortened copies change only the clock and all ten pass there. These raw runs used `CHECK_LIMIT=20`; a first attempt at the default 300 s was stopped after more than 10 minutes, with the same `NOT ENDED` lines. Neither `RESULT.md` nor the path files say that `formalize3/compiler/short.ts` is needed.
- **In the shortened copies**: 33 of 33 pass with pure waits shortened. With deadlines shortened too, `tell-review-overdue-overdue-told` passes and `survey-survey-overdue` fails: `route Survey:surveyOverdue: not found after WaitWeekEnd; visits Survey: 1, expected 2`.

| Expected path | Delivered path |
| --- | --- |
| happy | `completed` |
| missing field once | `complete-request-resubmitted-once` |
| out of stock, other model | `prepare-pick-laptop-switched-twice` |
| out of stock, wait once | `prepare-pick-laptop-waiting` |
| two rounds, then sent as it stands | `change-rounds-bound` |
| escalation, new date | `escalate-moved` |
| escalation, cancel | `escalate-cancelled` |
| withdrawal during the parallel work | `prepare-teams-cancelled` |
| low rating, follow-up | `check-rating-rated-low` (rating 2, exactly at the threshold) |
| no buddy named | `assign-buddy-assigned` |

**Quality of the checks.** Strong: route, visits, forms, files, variables and child count are all pinned. Weak points:

- **No path lets a team's five-working-day deadline pass.** Every escalation path reaches `notConfirmed` by a decline. The "unproved" list misses it, because the timer and the decline share one event name.
- `AMBIGUOUS` twice: `cancelled` also passes on `fill-request-cancelled-asked-again`, and `completed` on `prepare-supply-contract-contract-supplied-twice`. Both are the generic shortest routes, so little is lost.
- `change-rounds-bound` resubmits the same email each round, so its `welcome.md` check cannot show that a revision reached the email.

## Probes (my own paths, on copies)

| Probe | Result |
| --- | --- |
| Start date 2026-12-29, nobody answers, Head of People cancels | PASS: all three teams reach `notConfirmed` by the real timer |
| The same, then the date moves to 2030-04-01 | PASS: `completed`, with the dates computed again |
| Withdrawal card declined during the parallel work, then withdrawn | NOT ENDED: the card is gone and `PrepareTeams` keeps running |
| `survey-survey-overdue`, answer addressed to `root/Survey/2/survey` | PASS: the model is right and the generated path is wrong |

The computed dates are right: for Monday 2030-03-18, escalation is Monday 03-11, the email Wednesday 03-13, and the week ends Friday 03-22.

## Hierarchy and agent states

The composites are real phases (`RequestStage`, `Preparation`, `WelcomeEmail`, `BuddyStage`, `SurveyStage`, `LaptopStage`, `ContractStage`), each with a description, an outcome and `outputs` its leaves write.

There are no agent states, so there is no tier or effort to judge and no "Where this state sits" section to quote. The welcome email is a People Ops form plus a write step. That follows the source ("People Ops writes the welcome email"), but `MAPPING.md` does not say why no agent drafts it, though the expectations call that a natural agent state.

## What the model could not express

Declared departures:

- no public holidays;
- the stock retry ignores weekends;
- a wait has no deadline, so escalation can be noticed up to a day late while IT waits for stock;
- forms go to roles, not to the named buddy or manager;
- declining `AssignBuddy` or `FollowUp` cancels the run after day one;
- on a late request the teams cannot work while the Head of People decides (the owner's answer allows it);
- the survey deadline path. This one is a compiler fault, not a limit of the model.

Not declared:

- three different child processes from one spawn;
- a second chance to withdraw after a decline during the parallel work;
- whether a team refused or ran out of time.

## Findings

There are no `FRICTION:` lines, since there is no skill log. The closest is the writer's contested finding: "The path scripts one `survey` answer, meant for the second visit, and nothing holds it back on the first".

In the JSON, `skill` means Formalize3. Paths are under `docs/from-description-to-run/formalize3/`.

1. **High: deadline paths are wrong or missing.** In `compiler/artifacts.ts`, when a form's deadline passes and the form is reached again, address the later answer by surface id (`root/Survey/2/survey`); this passes in my rerun. In `compiler/routes.ts`, `usable()` leaves `deadline` out for children: generate one path per child deadline, with a near start date or a shortened timer.
2. **High: one spawn, one child type.** In `model.schema.json` and `compiler/chart.ts`, let a spawn list several processes, each with its own parameters and ends. In `writer/GUIDE.md`, say that different owners doing different work are different children.
3. **High: a declined withdrawal cannot be repeated during a spawn.** In `compiler/chart.ts`, `offeredAgain` covers only forms and waits. Offer the card again on a spawn without restarting its children, and store the reason given.
4. **Medium: delivered paths cannot be rerun as they are.** In `compiler/compile.ts`, write the command for the shortened copies into `RESULT.md`.
5. **Medium: timer and refusal merge into one event.** `compiler/completeness.ts` has a `merged-event` check, but it reports 0 findings here. Make it fire when the child end's own name is one of the two events, and have the writer record which happened.
6. **Low: waits.** In `model.schema.json` and `compiler/chart.ts`, allow a wait in working days and a wait with a deadline.
