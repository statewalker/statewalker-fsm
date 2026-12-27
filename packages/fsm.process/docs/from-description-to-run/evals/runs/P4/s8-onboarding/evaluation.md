# Evaluation: s8-onboarding, P4 (alternative D, compiler)

**Total 18 / 24. C9: not applicable (no agent states).** Everything below was rerun on two fresh copies with a frozen copy of the skill's scripts, plus seven probe paths of my own (kept outside the repository).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `validate --strict`: `valid: Onboarding, Preparation`, no warning; `cli build` exits 0. |
| C2 | 2 | 52 of 52 paths PASS on both copies, and all ten expected paths have a file. Two are only nominal: the out-of-stock wait ends by `stockBack`, never by the next day coming, and the "new date" is the same date (`tell-teams-teams-told`: 2030-03-04 to 2030-03-04). |
| C3 | 2 | Every stage, person, decision and wait is in the chart, and MAPPING.md matches it. Gap: a withdrawal does not cancel during the parallel work (a declared departure). `completeWithGap` comes from the owner's answer, so it is not an invention. |
| C4 | 2 | People are `asks`, routing is CEL tables, the three teams are spawned children joined on their end, dates are `at` timers, results come back through `shared`. Gaps: the notices to the manager and the teams reach nobody; the escalation does not name the team; WaitForStock ignores `confirmBy`. |
| C5 | 2 | Imperative descriptions and mostly checkable outcomes. Gaps: declines recorded as other facts (Escalate, WaitWeekEnd); `Owner` and `Rating` outcomes restate their input. |
| C6 | 2 | One event at a time, fixed spawn keys, `changeRounds` bounded at 2, no code imports. Gap: the day arithmetic gives a Sunday start a deadline four working days before instead of five, and accepts 2030-02-31. |
| C7 | 3 | 52 traces compared between the copies (end, steps, visits, children, files, vars, forms): no difference once run ids and times are masked. |
| C8 | 2 | LOG.md: 5 `compile.ts --check` runs, 0 `check.sh` runs by the writer, 427 s of machine time, $2.18, no dead end. The driver's stages.txt also lists a 439 s `p3fix` stage that LOG.md leaves out. |
| C9 | n/a | No agent state. |

## Hierarchy and agent states

Three composites, each a real phase with a description, an outcome and declared outputs its leaves write: `Welcome` (startTime, reception, schedule; gives welcome.md), `Preparation/Equipment` (model, stockNote; gives confirmation) and `Preparation/Registration` (contractFile; gives confirmation).

There are no agent states, so there is no tier or effort to list and no "Where this state sits" section to quote: no run wrote an `agent.*.json` job.

## My probes

| Probe | Result |
| --- | --- |
| Contract not attached | PASS: AskContract, then RegisterContract |
| Deadline already past, then moved to 2030-04-01 | PASS: escalated by the clock; confirmBy recomputed to Mon 25 Mar 2030 |
| Email day by its timer (`confirmDays` 0, start 2026-12-28) | PASS: `WaitEmailDay:emailDayCame` |
| Withdrawal, two teams confirmed and Payroll declines | PASS: `cancelled` |
| Withdrawal, IT declines, the two others silent | **NOT ENDED**: PrepareDesk and RegisterContract stay open |
| Start on Sunday 2030-03-03 | ends, but confirmBy is Tue 26 Feb (should be Mon 25) |
| Start on 2030-02-31 | accepted, treated as 3 March |

The 24 h and 72 h waits were not run: they are literals no parameter shortens.

## The path checks

- Useful: `complete`, `change-rounds-bound`, `tell-teams-teams-told`, the `*-cancelled` paths and the `check-request-incomplete-*` paths pin routes, visits, forms, files and vars.
- Vacuous: 16 files have the same answers as `complete`, and 7 `complete-request-completed-*-else` files are identical to each other. 31 of the 52 answer sets are distinct.
- `AMBIGUOUS`: preparation-confirmed-3 and -4 also pass on preparation-confirmed and -2; check.sh exits 1 for it.
- Not covered by any path: every timer, `Contract:notAttached`, and the values passed to the children (8 `NEEDED` lines).

## What the model could not express

- A cancel from any open step, a running spawn included (declared departure). The engine can do it; the model has no field for it.
- A path of the writer's own, or a wait shortened by a parameter (declared for the paths).
- A form addressed to one person: the buddy is a role, named in the message (declared as an assumption).
- A wait counted in working days: IT retries after 24 hours (declared as an assumption).
- Two deadlines on one step: WaitForStock (not declared).

What the library lacks that the source asks: cancelling during the parallel work, and actually telling the manager and the teams.

## Top three changes to the compiler, schema or guide

1. **A cancel at any point** (`alternatives/D-compiler/model.schema.json`, `compiler/chart.ts`, `writer/GUIDE.md`): raises C3 and C4.
2. **Real witnesses for paths** (`alternatives/D-compiler/compiler/artifacts.ts:155`, `compiler/routes.ts`): remove absent fields, drop duplicates, put deadlines in the past, move a date to a different one. Raises C2.
3. **Notices and escalations that carry their data** (`alternatives/D-compiler/compiler/completeness.ts`, `writer/GUIDE.md`): report a written file nobody sees, and a step after `missing` that does not name the item. Raises C4.

## Findings

1. **skill, high.** Compiler/schema: a withdrawn offer cannot cancel while the three teams prepare. Probe: IT declines as withdrawn, Facilities and Payroll stay silent; the run stays in Prepare with both forms open (NOT ENDED). Only when all three children have ended does Escalate open, and if all three confirm nobody is asked there. The checker raised `ASK cancel-anytime` in every round and the writer could only record a departure. The engine can do it: the skill's reference/shapes.md:8 describes a small withdraw form beside every waiting state.
   - Fix: alternatives/D-compiler/model.schema.json, compiler/chart.ts, writer/GUIDE.md: add a process-level `cancel` {role, event, end, until}; compile it to a `withdraw<State>` form on every waiting leaf up to `until`, the spawn included, whose answer leaves for the end; generate one path answering it while the children are open.
2. **skill, high.** Compiler, path generation: 52 paths hold only 31 distinct answer sets. 16 files play exactly complete.json's answers and 7 `complete-request-completed-*-else` files are identical to each other. The `*-else` files claim in RESULT.md/MAPPING.md to take the else side of `has(answer.x)`, but the answer still holds the field (request-requested-buddy-else sends buddy "Tom Weiss"). These checks are vacuous. The cause: artifacts.ts:155 skips `$absent` instead of removing the field.
   - Fix: alternatives/D-compiler/compiler/artifacts.ts:155: delete the field from the generated answer on `$absent`; then drop every path whose params, answers and stand-in rows equal a kept path's, and do not list it as coverage.
3. **skill, high.** Compiler, path generation: no path fires a timer, moves the date, or lacks the contract. The five-working-day escalation is reached only by a decline (OrderLaptop:unconfirmed is unproved); the out-of-stock wait only by `stockBack`, not `nextDayCame`; tell-teams-teams-told moves 2030-03-04 to 2030-03-04, so the recomputed deadline is untested; Contract:notAttached is dropped. My probes show the behaviour is right (p-deadline-past-moved, p-email-timer, p-contract-missing all pass), so only the generator is short.
   - Fix: alternatives/D-compiler/compiler/routes.ts and compiler/artifacts.ts: for a deadline `at` a cell, generate a path whose inputs put it in the past; give a re-asked date a value different from the first; use an absent parameter as the witness of notAttached. alternatives/D-compiler/model.schema.json: let `deadline.after` name a parameter, so a path can shorten 24h and 72h.
4. **skill, medium.** Neither the escalation form (Onboarding process.fsm.json:1082) nor the Head of People's form (:1163) says which team has not confirmed: both say "IT, Facilities and Payroll have not all confirmed". The data is in `shared` and TellTeams already filters it.
   - Fix: alternatives/D-compiler/writer/GUIDE.md (spawn): the step after `missing` names the items that did not finish, from `shared`; alternatives/D-compiler/compiler/completeness.ts: a finding when the step after `missing` shows no per-item result.
5. **skill, medium.** "Tells the manager" and "tells the teams" are files nobody is shown: manager-notice.md and new-date-notice.md are written to the root's data and no form displays them or any end outputs them.
   - Fix: alternatives/D-compiler/writer/GUIDE.md (write): a notice to a person is shown in a form to that person, or is an output of the end; alternatives/D-compiler/compiler/completeness.ts: report a written file that no step reads, displays or returns.
6. **skill, medium.** The skill's rules check calls `timestamp(vars.startDate + ...)` a rule that reads the clock (scripts/cases.mjs:32 matches every `timestamp(`), although it is pure (logs/p/findings-1.txt: "RULE IMPURE Onboarding/CheckRequest"). The final model computes dates with hand-written day arithmetic instead. It gives a Sunday start the wrong deadline (2030-03-03: confirmBy Tue 26 Feb, four working days before, not Mon 25) and accepts 2030-02-31 as a date.
   - Fix: .claude/skills/fsm-process-from-description/scripts/cases.mjs:32: flag only `now` and `state.enteredAt`, not `timestamp(` of data. alternatives/D-compiler/compiler/chart.ts and writer/GUIDE.md: offer a tested working-days helper.
7. **skill, medium.** WaitForStock has only `after 24h` (Preparation process.fsm.json:536), no `at confirmBy`. By the chart, a wait chosen shortly before the deadline delays the escalation by up to a day. Read from the chart, not run.
   - Fix: alternatives/D-compiler/model.schema.json: let a step carry several deadlines; alternatives/D-compiler/writer/GUIDE.md: a wait inside a deadline carries that deadline too.
8. **skill, low.** Some events record a decline as another fact: declining Escalate, WaitEmailDay or WaitDayOne is "People Ops reported the offer withdrawn" although those messages do not say declining cancels; declining WaitWeekEnd is `weekConfirmed`.
   - Fix: alternatives/D-compiler/compiler/completeness.ts: when a form's decline sends the event of one of its answers, require the message to say what declining does.
9. **skill, low.** The driver's final check prints `check: ok` while check.sh exits 1 on two AMBIGUOUS paths (preparation-confirmed-3 and -4). RESULT.md says "Unverified ... 2 finding(s)", so the two reports disagree.
   - Fix: alternatives/D-compiler/check.sh: print `check: ok, 2 ambiguous paths`, or drop the duplicate paths (second finding).
10. **scenario, low.** The expectations call the welcome email a natural agent state, but the source says People Ops writes it. This model uses a form, so C9 and the tier check do not apply, and MAPPING.md does not explain the choice.
   - Fix: scenarios/s8-onboarding/expectations.md: say whether a People Ops form is acceptable for the welcome email.

There are no `FRICTION:` lines in this folder (searched under `logs/`); the quotes come from `logs/p/findings-*.txt`.

While looking up fixes, after running the checks, I saw the first lines of the P3 evaluation of the same scenario, scores included. The evidence here is from this folder and my own reruns.
