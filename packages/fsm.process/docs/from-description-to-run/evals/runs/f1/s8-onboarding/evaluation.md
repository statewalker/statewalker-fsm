# Evaluation: s8-onboarding, run f1 (Formalize3)

Rerun on two fresh copies of the work folder (a, b) with a frozen copy of the skill's scripts. Every quoted result comes from those reruns, not from `RESULT.md`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: Onboarding, Preparation`, no warning; `validate: ok; build: ok` on every copy. |
| C2 | 3 | All 10 expected paths exist and pass; 38 of 38 generated paths pass on both copies **with the timers shortened**. On the library as delivered, 8 of 38 end (see "How the paths were run"). |
| C3 | 2 | Every stage, decision, person, wait and parallel group is in the chart. "The next working day" is not: IT retries after `1d`, Saturdays included (a declared departure). |
| C4 | 2 | People, waits, decisions and children use the right primitives. `Feedback` declares no `outputs` although the root gives its `rating` and `surveyComment`; the IT and Payroll phases were dissolved. |
| C5 | 2 | Descriptions are imperatives and events are single facts. Three decision outcomes cannot be false, and `Prepare`'s outcome does not hold on `teamMissing`. |
| C6 | 2 | Tables are pure, spawn keys are fixed per visit, the review loop is bounded and the date arithmetic is right. A declined withdraw form is never offered again in that state. |
| C7 | 3 | 38 of 38 paths identical between the copies: end, visits, children, variables and every `.md` file. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no dead end; 527 s of machine time, $1.905, 2 agent calls, 1 question round (`LOG.md`). |
| **Total** | **20 / 24** | |
| C9 | n/a | No agent state (`RESULT.md`, "Agent states: None"), so there is no prompt to quote and no tier to judge. |

## How the paths were run

The paths start on 2027-03-01, and the library keeps the source's real waits.

- **As delivered** (`check.sh` on the copy, `CHECK_LIMIT=25`; no 2027 timer can fire within the default 300 s either): copy a 8 PASS, 30 NOT ENDED, 0 FAIL; copy b the same, path by path (its last 10 paths ran on a second fresh copy, to save time). The 30 stop at a wait that is still open (19 at `WaitToSend`, 11 in `Prepare` before the escalation date). Only `cancelled` ends are reached.
- **Timers shortened** with the compiler's `short.ts`, which changes only the clock: 33 of 33 (`waits`) and 5 of 5 (`deadlines`), on both copies. `check.sh` still exits 1 on `waits`, for the `AMBIGUOUS` line.

C2 is scored on the shortened copies, since the scenario expects paths that shorten the dates. `RESULT.md` says "38 generated path(s) pass" and mentions shortened timers only for the 5 deadline paths.

## C2: expected paths

| expected | path | result (timers shortened) |
| --- | --- | --- |
| happy | `complete` (rating 3) | pass |
| missing field, then complete | `complete-request-completed`, `…-sets` | pass |
| out of stock, other model | `preparation-choose-laptop-other-picked-twice` | pass |
| out of stock, wait once | `preparation-choose-laptop-wait-picked` | pass |
| two rounds, then sent as it stands | `change-rounds-bound` | pass |
| escalation, new date, completion | `tell-new-date-teams-told` and 7 others | pass |
| escalation, cancel | `escalate-cancelled` | pass |
| withdrawal during the parallel work | `prepare-cancelled` | pass; the three children end `cancelled` |
| low rating with follow-up | `follow-up-not-held` (rating 2) | pass |
| no buddy named | `assign-buddy-assigned` | pass |

## Probes of my own

| probe | library | result |
| --- | --- | --- |
| offer withdrawn during the review; before day one | as delivered | pass (neither pair is taken by a generated path) |
| start date two days away: all three teams escalate at once, the date moves, six children in all | as delivered | pass |
| laptop choice and contract file reach the teams' forms (the two `NEEDED` lines) | as delivered | pass |
| rating 1, and rating exactly 2, lead to one follow-up | timers shortened | pass |
| **withdraw form declined, then the offer withdrawn** | as delivered | **NOT ENDED** |
| working-day arithmetic, ported to JavaScript, against a calendar walk, 2026 to 2032 | n/a | 10,228 of 10,228 lead dates right, and every start and week-end date |

The failing probe: `inspect --history` shows `withdrawPrepare` answered with `"action":"decline"` and no later request for it. `chart.ts:331-335` writes one rule, `forms.withdraw….status == "answered"`, and none for `declined`. In `WaitForDayOne` this can block a withdrawal until day one, against "at any point before day one".

## C3 to C6: what costs a point

- **Next working day (C3).** `WaitForStock` waits `1d`; a Friday choice reopens IT's form on Saturday.
- **End of the week (C3, minor).** `weekEndAt` is 00:00 UTC on the fifth working day, so the survey opens as that day begins.
- **Telling the manager (C3, minor).** `manager-notice.md` is a file of the run; the manager is told only if People Ops passes it on from `SendEmail`'s message. It is a declared assumption.
- **Hierarchy (C4).** `RequestIntake`, `WelcomeEmail` and `Feedback` are real phases with a purpose and an outcome. `Feedback` keeps `rating` and `surveyComment` as private `cells` and declares no `outputs`, while the root lists both as its own. The model's `Equipment` and `Contract` phases were dissolved ("its steps share no cell of their own") although each holds a loop, which `GUIDE.md` says keeps a phase.
- **Outcomes (C5).** `CheckBuddy` ("known to be named or not"), `CheckRating` ("above followUpRating or not") and `CheckRequest` always hold; `GUIDE.md` forbids this form. `Prepare` promises "Each team's confirmation", which is false when it sends `teamMissing`.
- **Decline as cancel (not scored; the route goes to an end the source names).** People Ops declining `AssignBuddy`, `WriteEmail`, `SendEmail`, `ReturnRequest` or `TakeOverRequest` cancels the whole onboarding, and none of those messages says so.

## The path checks

Most paths pin their own route, visit counts and child count. Weak spots:

- `AMBIGUOUS complete: its checks also pass on preparation-attach-contract-contract-given-twice, preparation-attach-contract-file-open-twice`: `complete` pins only `root.1`'s visits, not Payroll's in `root.3`.
- `change-rounds-bound` writes the same email in all three rounds, so a revision that was lost would still pass. Its `reviewEmail#2` check for `reject` is vacuous: the word is in the fixed message.
- `tell-new-date-teams-told` moves the date to 2027-03-15 both times, so the second move changes nothing.
- No path checks which team the escalation names, or the order for a Linux laptop.
- Of the withdraw forms, `ReviewEmail`, `WaitForDayOne` and `Escalate` are taken by no path.

## What the model could not express

1. A wait of working days: no rule can read today's date.
2. Different children in one spawn: the three teams are one `Preparation` that first picks its team. It works, with three routes in one chart.
3. A deadline on the step that runs the children: each team's forms carry the escalation date, and a laptop wait begun on the last day escalates up to a day late.
4. A form for one particular person: buddy, manager and new hire are addressed by role.

The library also lacks, without a departure saying so: a message to the manager or the teams (files only, noted as an assumption), and a withdrawal after the withdraw form was declined.

## Top three changes to the compiler, schema or guide

1. **`formalize3/compiler/chart.ts` (331-345):** ask the withdraw form again after a decline, and generate a path that declines and then withdraws. This would raise C6.
2. **`formalize3/compiler/chart.ts` (`prunePhases` and the phase outputs, 747-777):** apply `holdsLoop` to the "share no cell" test too, and give a phase as `outputs` the cells the process's ends return. This would raise C4.
3. **`formalize3/model.schema.json` and `compiler/chart.ts`:** a wait in working days (`{ "after": "1wd" }`), computed when the wait starts. This would raise C3.

Next in line: a finding for outcomes of the form "known to be X or not" (`compiler/model.ts`), which would raise C5.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill | high | A declined withdraw form is never offered again in that state. | `compiler/chart.ts:331` |
| skill | medium | A phase does not declare the root's result cells as `outputs`, and a phase holding a loop is dissolved. | `compiler/chart.ts` `prunePhases`, 747-777 |
| skill | medium | "Next working day" cannot be modelled. | `model.schema.json`, `compiler/chart.ts` |
| skill | medium | `RESULT.md` does not say that the 33 `waits` paths also ran on shortened timers; 30 of 38 paths do not end on the delivered library. | `compiler/compile.ts` (`--report`) |
| skill | medium | Declining a People Ops form cancels the hire, and the form does not say so. | `compiler/chart.ts`: add the consequence to the message; `writer/GUIDE.md`, **cancel** |
| skill | low | Generated rounds repeat the same answers, so a lost revision or date move passes; the escalated team is not checked. | `compiler/routes.ts:703-722`: vary the samples by visit |
| skill | low | Decision outcomes that are always true. | `compiler/model.ts`: report them |
| engine | low | `check.sh` on a library with real dates spends its whole limit on every waiting path and reports it as waiting on a form. | `scripts/check.sh`: name the armed timer and stop early |

There are no `FRICTION:` lines to quote. The writer's one remark (`LOG.md`): "The 13 that are left concern the date arithmetic, the review loop's bound and how a team's refusal ends."
