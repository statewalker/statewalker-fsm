# Evaluation: s8-onboarding, r3 (Formalize3 compiler)

Rerun on fresh copies (`a`, `b`) with a frozen copy of the skill's scripts. `F` is `processes/Onboarding/process.fsm.json`, `T` is `processes/TeamPart/process.fsm.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on every copy; `logs/validate-strict.txt`: `valid: Onboarding, TeamPart`, no warning. |
| C2 | 3 | All ten minimum paths are covered and pass (table below), on copies whose timers `short.ts` shortens. Overall 41 of 43 paths pass; 2 extra ones are REFUSED. See "What a plain run gives". |
| C3 | 2 | Every numbered step, person, wait and end is in the chart. One gap: while the manager's "wait" is on, IT's part has no deadline, so the five-day escalation can be missed (finding 1). |
| C4 | 3 | People are `asks`; the three teams are parallel children with their own outcomes; dates are timers; results reach the parent through `shared`. The hierarchy is judged below. |
| C5 | 2 | Descriptions are imperative and most outcomes name cells. Faults: `processes/TeamPart/process.json:65,69` describe `laptop/*.txt` and `contract/*.txt` as holding "the confirmation"; `ReadRating`'s outcome ("lowRating itself still calls for one") and the root's ("The survey is in rating and comment") are hard to read. |
| C6 | 3 | CEL tables only, no imported code. Spawn keys are fixed per visit (`team-part-<team>-v<visit>`), with `skipIf` on an existing confirmation (`F:1566`). The email loop is bounded at 2; every other loop has a person in it. |
| C7 | 3 | On the shortened copies both runs gave identical verdicts for all 43 paths. The 41 passing ones have equal routes, visits, child counts, variables and final files. |
| C8 | 2 | 3 `Compile`, 2 `Check`, 1 `Fix`; 675 s machine time, 3 agent calls, $2.031. It ended `unverified`: the fix round only contested the two refused paths, which is a dead end. |
| C9 | n/a | No agent states. |

**Total: 21 / 24**

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| happy path | `complete` (rating 3, not 4) | PASS |
| missing field once, then complete | `check-request-incomplete-arm-1`, `-2`, `-3`, `-5` | PASS |
| out of stock, other model | `team-part-pick-laptop-other-picked-twice` (two rounds) | PASS |
| out of stock, wait once | `team-part-pick-laptop-wait-picked` | PASS |
| two email rounds, then sent as it stands | `email-rounds-bound` | PASS |
| escalation, new date, completion | `escalate-moved-once`; by a real deadline in `team-part-*-deadline-passed-*` | PASS |
| escalation, cancel | `escalate-head-cancelled-none`, `-some-confirmed` | PASS |
| withdrawal during the parallel work | `prepare-cancel-asked` (nobody has confirmed yet) | PASS |
| low rating with follow-up | `follow-up-not-done` (rating 2, the boundary) | PASS |
| no buddy named | `assign-buddy-not-done` | PASS |

I also withdrew by hand after Facilities had confirmed and IT had declined. The run went to `TellTeams` naming only Facilities, and Payroll's child was cancelled. No generated path covers this.

## What a plain run gives

- `check.sh <copy>` exits 1 before any path: `LAYERS FAILED`, on `RULE NO CASE Onboarding/ConfirmedSoFar: someConfirmed`. This is a false alarm: passing paths take that event, for example `escalate-head-cancelled-some-confirmed`.
- With `CHECK_LAYERS=0` and the real timers, 7 paths pass (all `cancelled`). The others wait for dates in 2030, as `RESULT.md` says. I ran this pass with a 12 s limit and both copies at once, not one after the other, so its detailed "waits on" messages differ between copies and are not C7 evidence. In `a`, one of the two REFUSED paths showed as NOT ENDED.
- The verdicts in C2 and C7 come from `short.ts` copies (`waits`: 36 paths, `deadlines`: 7), run one after the other.

## The two refused paths

`complete-request-submitted-sets-2-incomplete` and `email-rounds-twice-some-confirmed`: `refused: gone: surface deleted`.

- The library is right. On the stopped run, `cli answer <run> root/WriteEmail/withdrawWriteEmail --value '{}'` on visit 3 was accepted and led to `TellTeams`.
- The generated path is wrong. It names the cancel form by its bare key, and the player gives a step to the first open form of that name (`src/hitl/answer-script.ts`, `next`), so it is spent on the first visit.
- With `root/WriteEmail/3/withdrawWriteEmail` and `root/ReturnRequest/2/withdrawReturnRequest` in the path files, both pass.
- The working tree's `formalize3/compiler/artifacts.ts` already names later visits this way (uncommitted when I read it). This folder was compiled without it.
- The writer's reason in `MAPPING.md` blames the closed form of an earlier visit. That is close, but it put a compiler fault in the source's departures table.

## Hierarchy and agents (C4)

- `Request`, `Preparation`, `Email`, `Buddy` and `Survey` are real phases with one purpose; `Laptop` and `Contract` are real regions of `TeamPart`. Each has a description, an outcome and `outputs` its leaves write.
- The cancel is offered on every waiting step before day one and routed at the phase level. It is gone from `MeetBuddy` on.
- There are no agent states, so there is no tier, effort or "Where this state sits" section to judge or quote. The welcome email is a form for People Ops followed by a code step that composes `welcome-email.md`. The source says People Ops writes it, so this is a fair reading, but `MAPPING.md` does not say why people were chosen over agents.
- Four `…Late` states in `T` and one in `F` only record that nobody answered. They are compiler noise in the chart.

## Path checks

No `AMBIGUOUS` line. Each path pins its route, visits, variables, files and child count, so the checks are not vacuous. Weak spots: `retryAt` and the children's `laptop` and `contractFile` parameters are never checked where used (`NEEDED` lines), and no path has a partial confirmation at the withdrawal during `Prepare`.

I compared the working-day formula with a day-by-day count for every weekday and 1, 3, 5 and 7 days: no mismatch.

## What the model could not express

Declared departures:

- a form for the one person named (buddy, new hire, manager) goes to a role;
- public holidays are not left out of the working days;
- IT types the next working day itself, since rules cannot read today's date;
- the two contested paths, which are not departures from the source.

Not declared, found here:

- **The wait for stock has no deadline** (`T:592`, only `retryAt`). I answered `retryDate: 2031-06-01` for a start on 2030-03-04; it was accepted and IT's child sat in `WaitForStock` with no form.
- **A refusal does not escalate early.** The expert said a decline goes to the Head of People "without waiting for the deadline". After IT declined, the root stayed in `Prepare` with the other two forms open: `teamMissing` needs `children.all(c, c.status == "done")`.

## Findings

1. **skill, high**: a wait inside a deadlined part loses the deadline. Fix: `formalize3/compiler/completeness.ts` reports a wait in a child whose forms have a deadline; `formalize3/model.schema.json` lets a `wait` carry a `deadline`; `formalize3/writer/GUIDE.md` says so under **wait**.
2. **skill, high**: a cancel on a later visit is generated under its bare key, so the path is refused. Fix: `formalize3/compiler/artifacts.ts` names the visit's form (in the working tree already); recompile and rerun this scenario.
3. **skill, medium**: `missing` fires only when every child is done. Fix: `formalize3/model.schema.json` and `formalize3/compiler/chart.ts` add an early option to `spawn.missing`, firing on the first child that ends outside `join.ends`.
4. **skill, medium**: a rule reading `shared` gets no case, so `check.sh` stops before the paths. Fix: `formalize3/compiler/compile.ts` writes a `shared` case for such a branch (`cases.mjs` already reads `c.shared`).
5. **skill, low**: exported files all take the outcome of the step that writes them. Fix: `formalize3/compiler/chart.ts:1214` describes each path by its own cell.
6. **engine, low**: the refusal says "an answer breaks the form's schema" when the form was closed. Fix: `check.sh` prints that hint only for schema refusals.

There are no `FRICTION:` lines: this run has no session log of the skill's kind.
