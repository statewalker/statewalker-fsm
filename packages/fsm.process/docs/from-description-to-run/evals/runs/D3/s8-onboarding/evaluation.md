# Evaluation: D3 (compiler) / s8-onboarding

Total **17 / 24**. C9: not applicable (no agent states). Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. "Probe" paths are the evaluator's own, run in a separate copy; they are not in this folder and earn no C2 credit.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt`: `valid: Onboarding, Preparation`, no warnings; `build: ok` on both copies. |
| C2 | 1 | 6 of the 10 minimum paths are covered and pass (table below). All 19 kept paths pass, but nothing in `paths/` enters `GatherWithdrawals`, `CheckWithdrawal`, `Escalate` or `TellTeams`, and none sends `CompleteRequest:completed`. |
| C3 | 1 | Two omissions: the source's waits, and withdrawal "at any point before day one" (below). Everything else is in the chart. |
| C4 | 2 | Forms, decisions, spawn and join, expiring forms for the 5-working-day deadline, and results through shared data are right. Faults: waits are text in forms, one generic child type for three different jobs, `SurveyStage` declares no outputs. |
| C5 | 2 | Descriptions are imperatives and most outcomes checkable. Faults listed below. |
| C6 | 3 | No code: CEL tables only. Spawn keys carry the visit (`preparation-<owner>-v<visit>`), writes are idempotent, `changeRounds` is bounded at 2, and every other loop has a person in it. |
| C7 | 3 | All 19 traces (end, steps, visits, children, files, vars, forms) are identical between copies: `19 traces 0 diffs`. |
| C8 | 2 | 3 validate attempts (`compile --check`), 6 check runs (the guide's whole allowance), 757 s wall, 739 s machine, $2.90. One failed validate inside a check run (E1, a computed `shared[...]` path in a rule), then a detour into the compiler's source to learn why paths were dropped. |
| C9 | n/a | No agent states, so no real-agent run, no tier or effort to judge, and no "Where this state sits" prompt section to quote (0 `agent.*.json` job files). |

## C2: the minimum paths

| Expected | Path | Result |
| --- | --- | --- |
| happy | `complete` (rating 3) | pass |
| missing field, then complete | none: `complete-request-completed` dropped by the simulator | **missing** (probe passes) |
| out of stock, other model | `preparation-confirmed-3` | pass |
| out of stock, wait once | `preparation-confirmed-4` | pass, though nothing waits |
| two email rounds, then sent as it stands | `change-rounds-bound` | pass |
| escalation, new date, completion | none: `tell-teams-teams-told` dropped after failing | **missing** (probe passes: 4 children, send date 2030-03-27) |
| escalation, cancel | none: `escalate-cancelled` dropped after NOT ENDED | **missing** (probe passes) |
| withdrawal during parallel work | none: `check-withdrawal-cancelled` dropped | **missing** (probe passes once the other two teams answer) |
| low rating, follow-up | `check-rating-low-rating` | pass |
| no buddy named | `check-buddy-no-buddy` | pass |

The library is right on all four missing routes. The gap is in path generation. A probe with a start date two days away also shows the deadline expiring all three forms and escalating.

## C3: omissions

- **Waits.** IT's retry "the next working day", the sending date, day one and the end of the week are only words in forms; the run waits for none of them. `waitPicked` reopens `Equip` at once. This is declared as a departure, but the engine has `after` and `at` timers (`reference/waits.md`).
- **Withdrawal.**
  - Between `SendWelcome:sent` and day one no form can record it. Probe `p-withdraw-after-sent`: a decline at `Meet` ends `incomplete`, not `cancelled`. RESULT.md says "Every form before day one can record the withdrawal", which does not hold for these days.
  - During the parallel work, IT's withdrawal leaves Facilities and Payroll working. Probe `p-withdraw-others-open` stays open on `prepareDesk` and `register` until they answer or the deadline passes. This part is declared as a departure.
- Not penalised: `RemindSurvey` and the end `incomplete` follow the owner's recorded answer. The day-one "not met" route to `incomplete` is the writer's own extension.
- Minor: `Escalate`'s message does not say which team is late. The notices to the teams and the manager are files in the run; nobody is shown `new-date.md`.

## C4: hierarchy and primitives

- `WelcomeStage` is a real phase with a description, an outcome and declared file outputs.
- `SurveyStage` is a real phase but declares no `outputs`, although `rating` and `comment` are written inside it and are results of the root.
- `RequestStage`, a stage of the source, was dissolved by the compiler ("it shares 1 cell(s) inside while 9 cross it").
- `Preparation` is one process with a `Route` decision over three unrelated branches. All three end `confirmed`, so the end does not say what was confirmed. The expectations ask for three children.
- Writing the welcome email is a People Ops form. The source says People Ops writes it, so this is acceptable, but MAPPING.md does not say why no agent is used.

## C5: descriptions

- `PickLaptop:notConfirmed`: "The manager's laptop choice did not confirm." and `AttachContract:notConfirmed`: "People Ops' contract file did not confirm." are not facts anyone would recognise.
- `Escalate` has three `cancelled` rows with two descriptions; MAPPING.md shows only "The Head of People recorded the offer as withdrawn", hiding the actual cancel decision.
- `Prepare`'s outcome ("Each team's confirmation is in the shared data") does not hold when it sends `unconfirmed`.
- MAPPING.md's Goals section covers the two processes only, not `WelcomeStage` or `SurveyStage`.

## The path checks

- Three `AMBIGUOUS` lines: `complete` also passes on `preparation-confirmed-5`; `preparation-confirmed-2` on `-3` and `-4`; `preparation-confirmed` on `-3`, `-4` and `-5`. `complete`, `preparation-confirmed` and `preparation-confirmed-2` play the same answers: three copies of one run.
- The `forms`, `vars` and `welcome.md` checks repeat the request's values in nearly every path, so they tell little. No path checks the desk number, the asset tag, the switched model or `send-on.txt`; `-3` and `-4` differ only by the route step. The values are right when inspected (`Laptop: Linux, asset tag LT-1`; `Desk number: 4-117`).
- `change-rounds-bound`, `check-rating-low-rating` and the per-step cancel paths do pin what makes them distinct.

## What the model could not express

- Declared: withdrawal at any instant across parallel steps; pure waits; a form addressed to one particular person.
- Not declared: withdrawal between sending the email and day one; which team is late, in the escalation.

## Findings

No `FRICTION:` lines exist: this was not a skill session. Findings against the compiler use the target `skill`.

1. **High, compiler `artifacts.ts`**: a failed join answers every remaining child with the default route. In the `missing` branch `hops = k === 0 ? short : normal`, and `normal = childRoute(child, sp.join.ends)` is called without the item's parameters, so Facilities and Payroll get `equip` answers. Both escalation paths were lost to this.
2. **High, `model.schema.json`, `compiler/chart.ts`, `writer/GUIDE.md`**: no wait step and no cancel-at-any-point, though the engine supports timers and the skill documents both (`reference/waits.md`, `reference/shapes.md`).
3. **High, `check.sh` (D)**: dropped paths still end in `check: ok`. The four stages around escalation are left unrun and the run is reported verified.
4. **Medium, compiler `artifacts.ts` `formAnswers`**: a pre-filled field keeps the shown value even when it is empty, so a returned request is never completed and `complete-request-completed` is dropped.
5. **Medium, `writer/GUIDE.md`**: nothing asks for separate child processes when parallel jobs differ in kind.
6. **Medium, compiler `simulate.ts`**: generated checks do not cover values handed back by children.
7. **Low, `compiler/compile.ts` line 207**: dropped names are read as `name:` with the colon, so RESULT.md's table still lists `tell-teams-teams-told` and `escalate-cancelled`. RESULT.md also opens "Unverified" while LOG.md says "verified".
8. **Low, `compiler/chart.ts`**: `SurveyStage` gets no `outputs` for cells that are root results.

## Top three changes for the score

1. `compiler/artifacts.ts`: choose each child's route from its own parameters in the `missing` branch, as the `join` branch does, and give an empty pre-filled field its example. Restores three of the four missing paths; the withdrawal path also needs a child route ending `offerWithdrawn`.
2. `model.schema.json` + `compiler/chart.ts` + `writer/GUIDE.md`: a `wait` step (a duration, or a date from a cell, shortened by a parameter in paths) and a process-level `cancelAnytime`.
3. `check.sh` (D): fail when a dropped path leaves a step or an end's route with no passing path, and name it.
