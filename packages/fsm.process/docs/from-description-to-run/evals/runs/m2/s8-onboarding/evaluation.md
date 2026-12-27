# Evaluation: s8-onboarding, m2 (Formalize3)

Total **20 / 24**. C9: not applicable (no agent states).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `cli validate processes`: `valid: Onboarding, Preparation`, exit 0, with `warning D5 Preparation Preparation/Laptop`. `cli build`: exit 0. |
| C2 | 3 | All ten minimum paths of `expectations.md` are covered. In the clock-shortened copies all 42 paths pass (37 + 5), twice. On the library as delivered, timed paths do not end (below). |
| C3 | 1 | Two points off: (1) the wait until the next working day is missing (a declared departure); (2) "at most two rounds" does not hold when the manager declines the review. The rest of the source is in the chart; the additions (survey reminder, second buddy, `notComplete`) come from the expert's answers. |
| C4 | 2 | Forms, decisions, three parallel children and the join are right, and `escalateAt`, `sendAt`, `startAt` are timers. IT's wait is only text in a form (`OrderLaptop`), and a child's failure reaches the parent only as "a team": `Escalate` does not say which or why. |
| C5 | 3 | Imperative descriptions, checkable outcomes, one fact per event; composites (`Intake`, `WelcomeEmail`, `Feedback`, `Laptop`, `Contract`) have one purpose and outputs their leaves write. |
| C6 | 3 | CEL tables and `write` blocks, no trigger or handler code. Spawn key is `preparation-<team>-v<visit>`; `skipIf` spares confirmed teams. No loop lacks a person. The bound defect is scored under C3. |
| C7 | 3 | 42 of 42 traces compared between copies a and b: same end, visits, children, files and vars. Recompiling `model.json` gives identical `processes/`, `paths/` and `MAPPING.md`. |
| C8 | 3 | `LOG.md`: 3 `Compile`, 2 `Check`, 1 `Fix`, 529 s of machine time without the expert's wait, $1.856, no dead end. |
| C9 | n/a | No agent states, so there are no tiers or efforts to list and no prompt to quote. |

## How the checks were run

- The skill's `check.sh` on a plain copy was stopped after about 7 minutes, with only `cancelled` finished. `complete` alone, limited to 40 s, gives `NOT ENDED complete (... form withdrawUntilSending ... is open ...)`: it waits for a date in 2027.
- The full reruns therefore used the compiler's `short.ts` copies (`waits`: 37 paths, `deadlines`: 5), as its driver does. The two `waits` runs exit 1 although every path passes; both print two `AMBIGUOUS` lines, which set that status.
- The scripts were a frozen copy; `short.ts` and `compile.ts` ran from the repository.

## Probes

| probe | result |
| --- | --- |
| manager declines the review four times, then approves | `ReviewEmail` 5, `ReviseEmail` 4, `changeRounds` unset, `TellManager` not reached: the bound is escaped |
| start date Friday 2027-03-19 | `weekEndAt` = `startAt` = 1805414400000: the survey opens on day one |
| start date in the past, unshortened library | all three children end `late`, `Escalate` opens, cancel ends `cancelled`: real `at` deadlines fire |
| dates for 2027-03-15 (Monday) | escalate Mon 03-08, send Wed 03-10, week end Fri 03-19: correct |

## Expectations

| expectation | met |
| --- | --- |
| forms, request asked until complete, buddy assigned when none named | yes |
| three different children, joined, each with its result | yes (one `Preparation` process routed by owner) |
| two rounds, then sent as it stands with a note to the manager | on reject yes; on decline no; the note is only a file |
| out of stock: other model, or wait a working day | other model yes; no wait |
| escalation, new date recomputed, cancel | yes |
| survey of 2 or below leads to a follow-up | yes |
| withdrawal before day one, tested during parallel work | yes (`prepare-cancelled`) |

## Path checks

Most paths pin route, visits, vars and files, so they are not vacuous. Weak spots: `visits` on the IT child names contract states it never enters, which makes `complete` ambiguous with the contract-missing path; the second `orderLaptop` form is not checked for the other model; the contract-missing path starts with a contract attached. The short cancel paths pin few facts, and `prepare-cancelled` does not check that three children were running.

## What the model could not express

- A wait until the next working day, and a wait that a deadline can cut short (departure).
- A form addressed to one named person: the buddy's form goes to the role `buddy` (departure).
- Not declared: delivering a notice. `teams-notice.md` and `manager-notice.md` are files nobody is shown when they are written.
- Not declared: which team failed to confirm, in the escalation. This may be the writer's omission rather than a limit of the model.

## Top three changes

1. `formalize3/compiler/chart.ts` (with `routes.ts`): bound every rule that sends the loop's event, and generate a bound path through each such answer.
2. `formalize3/model.schema.json` (with `compiler/chart.ts`, `writer/GUIDE.md`): a wait in working days from now, with an optional deadline.
3. `formalize3/writer/GUIDE.md` (with `compiler/completeness.ts`): an escalation after `missing` names the items that failed and why.

## Findings

`skill` here means the Formalize3 compiler, schema or guide. There are no `FRICTION:` lines: no session log of that kind exists.

1. **skill, high**: The bound of the email review loop is lost on a declined review. The model has two changesAsked answers (reject, declined) and one loop of bound 2; formalize3/compiler/chart.ts:312-329 takes rules.findIndex(event) and guards and counts only the first. The declined rule (processes/Onboarding/process.fsm.json:2006) has no bound and no count. Reproduced: four declines gave ReviewEmail 5, ReviseEmail 4, changeRounds unset, TellManager never reached. MAPPING.md:162 says 'the two rounds still bound it'. The routes and rules layers and the 42 generated paths did not catch it.
   Fix: formalize3/compiler/chart.ts: apply the bound, the count and the exhausted rule to every rule that sends loop.event; formalize3/compiler/routes.ts: generate a loop-bound path through each answer (the declined one too).
2. **skill, high**: 'Waiting means IT tries again the next working day' is not a wait: PickLaptop:waitPicked reopens OrderLaptop at once with a line of text asking IT to wait. The writer declared it a departure: the model has no clock, and a wait cannot also carry a deadline.
   Fix: formalize3/model.schema.json: a wait relative to now in working days, and a deadline beside a wait; formalize3/compiler/chart.ts emits both timers; formalize3/writer/GUIDE.md: an example.
3. **skill, medium**: The library's own paths/ do not pass with the skill's check.sh: 'NOT ENDED complete ... withdrawUntilSending is open', because the paths wait on real 2027 dates. They pass only in the copies compiler/short.ts makes, where each timer is a fixed 1500 ms, so no path fires a computed date. RESULT.md says '42 generated path(s) pass' and mentions the shortened timers only above the five late paths.
   Fix: formalize3/compiler/artifacts.ts: shorten through the path's parameters or a timers block that check.sh reads; formalize3/compiler/compile.ts (--report): state that every timed path ran in a shortened copy.
4. **skill, medium**: The Head of People is not told which team is unconfirmed or whether it was late or turned down: the Escalate form lists all of params.teams ('not every team (it, facilities, payroll) has confirmed').
   Fix: formalize3/writer/GUIDE.md (spawn): the step that `missing` routes to names the items without a shared result and the child's end; formalize3/compiler/completeness.ts: a finding when it does not.
5. **skill, medium**: Weak path checks. visits pins contract states on the IT child (root.1/RegisterContract: 0), which never enters them, so `complete` also passes on preparation-register-contract-contract-missing (AMBIGUOUS). After 'other model', orderLaptop#2 checks the same three strings as #1, not Linux. In the contract-missing path the contract was attached in the request. NEEDED: laptop and contract are not checked where used.
   Fix: formalize3/compiler/simulate.ts: pin visits of every child on the states it can reach, and prefer form strings that differ from the previous showing; formalize3/compiler/children.ts: choose parameters under which the branch is plausible (contract empty).
6. **skill, low**: weekEndAt is Friday 00:00 UTC, so with a Friday start it equals startAt (probe 2027-03-19) and the survey opens as soon as the buddy has met the new hire.
   Fix: formalize3/writer/GUIDE.md (wait): for 'end of the day/week' use the end of the day, and give an example at the edge.
7. **skill, low**: teams-notice.md and manager-notice.md are written but no form shows them to the teams or the manager; teams already confirmed are skipped and never see the new date.
   Fix: formalize3/writer/GUIDE.md: 'X tells Y' is a file plus a form or notice addressed to Y, or a departure.
8. **skill, low**: cli validate warns D5 on Preparation/Laptop; the writer contested it.
   Fix: formalize3/compiler/chart.ts: move the laptop cells only this phase uses into it.
9. **scenario, low**: Expectations call the welcome email 'a natural agent state', but the source says People Ops writes it. A person's form is faithful, and leaves C9 without a run.
   Fix: expectations.md: accept either form or agent.
