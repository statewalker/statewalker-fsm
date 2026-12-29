# Evaluation: p1-party-wall (Formalize3, full)

Rerun on two fresh copies (`f3-evals/full/p1-party-wall/eval/p1-party-wall/{a,b}`) with a frozen copy of the skill's scripts.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 1 | 1 | 2 | 2 | 3 | 3 | 2 | **17/24** | not applicable (no agent states) |

## How the paths were run

- `check.sh` as asked stops on both copies: `LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run`. The only finding is `NO CASE Dispute/Appointing/NeighbourAppoints: counterLate`. It is a false alarm: path `dispute-neighbour-appoints-counter-late-under-notice` takes that event.
- With `CHECK_LAYERS=0` on the library as compiled (`a-plain.out`, limit 15 s): 50 PASS, 9 NOT ENDED. The 9 are the 8 deadline paths and `work-part-access-notice-access-noticed`, which wait on real 10 or 14-day timers.
- With the timers shortened by the compiler's `short.ts`: 51 + 8 = 59 of 59 PASS on both copies, no AMBIGUOUS line.
- Eight paths of my own (`eval/p1-party-wall/probe/paths/`), on a shortened copy: 8 of 8 end `done`. They check only the end.

## Scores

- **C1 = 3.** `valid: AppealWindow, BuildingWork, DamageClaim, Dispute, Neighbour, WorkPart` (RESULT.md has the same under `--strict`); build ok.
- **C2 = 1.** Every shipped path passes, but coverage of the expected ends is 4 of 7: e1, e3, e6 and e7 yes; e2 (Scotland), e4 (done with the additional works) and e5 (done under an award) no.
  - All 10 paths that reach `WorksAward`, and all 4 that answer a counter notice, end `givenUp` or `notAllowedAsPlanned`. None ends `done`.
  - Minimum paths: 1, 8 and 9 are covered. 7 is covered only through the court. 2 and 10 are covered only in pieces (the consented job takes emergency access; the 14-day notice and damage are run on minor work). 3, 4, 5 and 6 are not covered.
  - The chart can do them: my probes for 2, 3, 4, 5, 6 and 10, and for an award that limits the work, all end `done`. The gap is in the generated paths.
- **C3 = 1.** The main line is faithful: notice of 2 to 12 months, 14 days, counter notice in a month, silence leads to a dispute, appointment on the neighbour's behalf, appeal, access, emergency. What came from the expert is marked. Missing:
  - **Payment by the neighbour** (i19, x7, x8): only words in the terms; no step asks for or records it.
  - **Workmen**: not in `roles`; the owner's `DoPart` stands for them.
  - **Scotland** (e2): out of scope with a reason, and named only in the `Plan` message; there is no way out for it.
  - **Damage and new access during the works** (p6): damage is asked only at `Claims`, after the parts end; access is fixed at `Begin`.
  - **A counter notice inside the month** can be served in a dispute only on the `NeighbourAppoints` form, not after a surveyor is appointed (left open in RESULT.md).
- **C4 = 2.** People are forms, data choices are decisions, neighbours, parts and appeal windows are parallel children, waits are timers. The composites are real phases with outcomes and declared outputs. Faults:
  - The two surveyors answer one `surveyor` form, so i12 and i13 (terms offered, agreed or countered) are not modelled. It is a declared departure.
  - `Neighbour`, `Dispute`, `WorkPart`, `DamageClaim` and `AppealWindow` declare no `outputs`. Results go up through shared text files, and `Verdict` tests them with `contains("changed")`.
  - Agent states: none, so there is no tier or effort to judge and no "Where this state sits" prompt to quote.
- **C5 = 2.** Imperative descriptions and mostly checkable outcomes. Faults: the check prints 5 event lines (`consentWithCounter`, `changedCaused` and `changedNotCaused` join two facts; `notAppointed` and `disputeDropped` have the wrong subject). In the chart, `Parts` has the same sentence as outcome, goal and acceptance.
- **C6 = 3.** CEL tables only, no trigger code or imports; spawn keys fixed by item and visit; every loop has a person in it. One data fault, not a rubric fault: a notice of 2026-12-31 gives `First day allowed: 2027-02-31` (probe `x-month-end`).
- **C7 = 3.** Both copies give the same PASS lines (the paths check their children). All 565 shared and data files compared (500 + 65) are identical.
- **C8 = 2.** 6 `Compile` (validate) attempts, 5 `Check` runs, 4 fixes, 3254 s machine time, $8.301, 12 agent calls, 2 question rounds. No dead end.
- **C9: not applicable.**

## The path checks

They are not vacuous: they pin route, visits, forms, files, vars and children, and none is AMBIGUOUS. But `paths-needed` reports 47 of 87 crossings that no path checks, among them the surveyors' names, `awardTerms`, `setAsideWhy` and every parameter of `Dispute`. 8 of 26 decision branches are reported as untaken.

## What the model could not express

- Declared departures: a form goes to a role, not to one person, so two surveyors share a form; no step reads today's date, so people type the dates; days spent in dispute are not counted one by one (the year restarts at the award).
- Not declared: no calendar arithmetic. Months are added by string surgery repeated through the model, which gives the 31 February above.
- Giving up works only on the owner's own forms, not while a neighbour or surveyor is answering (an assumption in RESULT.md).

## Findings

1. **skill, high.** The generated paths avoid "done" after a dispute or counter notice. When a child's event cannot reach the wanted end with the sampled data, the path is dropped (`simulate.ts:496`; RESULT.md lists the drops) and the one kept declines `Begin`. Fix: in `compiler/routes.ts` and `simulate.ts`, build for each child end a path that goes on to the successful end, and report a missing one as a finding.
2. **skill, high.** The model leaves out the neighbour's payment and the workmen, and three review readers did not report either. Fix: in `writer/GUIDE.md`, have the writer list every person and every "must pay / give / tell" of the source, each with a step or an out-of-scope line; check it in `compiler/completeness.ts`.
3. **skill, medium.** No month arithmetic. Fix: an `addMonths(date, n)` helper that clamps to the month's end, in `compiler/model.ts`, named in `writer/GUIDE.md`.
4. **skill, medium.** `cases.mjs` reports `counterLate` as an error although a shipped path takes it, and the default `check.sh` then runs no path. Fix: in `scripts/cases.mjs`, make NO CASE a warning when a path's route holds the event.
5. **skill, medium.** Two people of one role share a form. Fix: let `model.schema.json` address a form to a named person (a cell or parameter).
6. **skill, low.** A compiled library with long timers cannot be checked by the skill's `check.sh` alone. Fix: give `check.sh` a shortened-timer mode, or have the compiler mark such paths.

There is no `FRICTION:` line to quote: `LOG.md` comes from the driver.

## Top three changes to the compiler, its schema or the guide

1. `compiler/routes.ts` and `compiler/simulate.ts`: paths that go through each child end to success (C2).
2. `writer/GUIDE.md` and `compiler/completeness.ts`: account for every person and duty of the source (C3).
3. `model.schema.json` (with `compiler/model.ts`): a form addressed to a named person, and a month helper (C4, and the wrong date).
