# Evaluation: s8-onboarding (e0a, Formalize3)

Total **19 / 24**. C9: not applicable (no agent states).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes`: `valid: Escalation, Onboarding, TeamSetup, TeamUndo`, no warnings; `cli build` exits 0. (`--strict` alone adds D5 on TeamSetup/Equipment.) |
| C2 | 2 | 9 of the 10 minimum paths have a file whose run ends as expected. Seven pass fully. Escalation with a new date (`teams-again-all-confirmed`) and escalation cancelled (`work-and-decision-not-moved`) end as expected but fail their own child count. Withdrawal during the parallel work has no file. Scored on the rubric's literal test, `ended (<expected event>)`; counting full passes only (7 of 10) it would be 1. |
| C3 | 2 | All stages, people and waits are present, and the undo work comes from the expert's `after-cancel` answer, so it is not invented. One point off: the Head of People's decision waits for the late teams (probe below). Smaller gaps: `next working day` is 1 day (declared), and the Head is not told which teams are late. |
| C4 | 2 | People are `asks`, decisions are event tables, waits are `at`/`after`, and children hand results back through `shared/setup/*.md`. Point off: TeamSetup and Escalation are switches over unrelated work, not separate child types, and a decision is joined with the work it should stop. The composites are real phases (Intake, Preparation, Welcome, DayOne, Feedback, Equipment, Contract), each with a description, an outcome and outputs. The welcome email is a People Ops form plus a composed file, which the source allows ("People Ops writes"). |
| C5 | 2 | Imperative descriptions and checkable outcomes. Point off: `WorkAndDecision.dateMoved` states two facts ("moved the start date and the late teams' work came to its end"), and the mapping lint flags it and `notMoved` for naming a person where the sender is the join. |
| C6 | 3 | No handwritten code: event tables only. Spawn keys are fixed per visit (`team-setup-<owner>-v<visit>`), `skipIf` spares confirmed teams, changes stop at 2 rounds. Rules layer: 63 leaves, 21092 cases, ok. Routes layer ok. |
| C7 | 3 | All 52 paths ran on two fresh copies: same verdicts, and all 52 traces are equal once run ids, home paths and epoch times are masked (end, steps, visits, children, files, vars, forms). |
| C8 | 2 | 3 `Compile`, 2 `Check`, 1157 s of machine time, $4.02. Not 3: the parallel model checks overwrote each other and were rerun, and the session ended `unverified`. |

## What was rerun

- **Shortened timers** (`formalize3/compiler/short.ts`, copies a and b): `waits` 43 paths, 35 PASS and 8 FAIL; `deadlines` 9 paths, 4 PASS and 5 FAIL. Every FAIL is `children TeamSetup: n, expected n-1`.
- **The folder as delivered**, 30 s per path (CHECK_LIMIT; the default is 300): a 12 PASS, 36 NOT ENDED, 4 FAIL; b 12 PASS, 36 NOT ENDED, 4 FAIL. A path that reaches a wait cannot end here, since the dates are in 2027. Six of these paths first stopped before any timer because of load on the machine (12 jobs at once); rerun with fewer jobs, they too stop at a real wait. The verdicts did not change.
- A first run at the default limit was stopped after 16 paths, because each waiting path used the full 300 s. Copies a and b ran at the same time, not one after the other, each in its own folder.

## Probes (paths written by the evaluator, not in the work folder)

- Head cancels, late team silent: `NOT ENDED`; `root: Onboarding/Preparation/WorkAndDecision (running)`, `root.4: - (completed, Escalation)`, `root.5: Escalation/LateTeams (running)`.
- Head moves the date, late team silent: the same.
- Offer withdrawn during the parallel work, undo answers at root.4 to root.6: `ended (cancelled)`, children TeamSetup 3, TeamUndo 3.

## Agent states

None, so there is no tier or effort to judge and no "Where this state sits" prompt to quote. People do every step; code composes the files.

## The path checks

Paths pin route, visits, form contents, files, variables and child counts, so most are distinct. One is AMBIGUOUS (`complete`). The low-rating paths use exactly 2, which pins the boundary, but both go through a follow-up not held twice; none shows it held the first time.

## What the model could not express

- Declared: the next working day (a fixed 1 day instead); public holidays; a form for one named person (the buddy and the manager are roles); that an assigned buddy is from the team.
- Not declared: a join that fires on the first deciding child and withdraws the rest; three different child processes under one join.

## Top three changes to Formalize3

1. `compiler/simulate.ts`: count grandchildren, and number children correctly after a withdrawal (C2, C8).
2. `model.schema.json` with `compiler/chart.ts`: a join that ends on a named child end and withdraws the others (C3, C4).
3. `model.schema.json` with `writer/GUIDE.md`: a spawn of several fixed processes with one join (C4).

## Findings

There are no `FRICTION:` lines to quote: LOG.md is written by the driver.

1. **skill, high**: Formalize3 path generator: the expected child count leaves out grandchildren. 13 of 52 generated paths fail only on `children TeamSetup: 5, expected 4` (or 4, expected 3); all 13 end as expected. They include every escalation path, so the run ended `unverified` and the writer spent a Fix visit contesting it.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/simulate.ts:376 adds only `plan.spawns.length` for the direct spawn: also add 1 per process for every entry of each played child's `kids` (children.ts:43 already collects them).
2. **skill, high**: The Head of People's decision has no effect until the late teams stop. `Escalation` runs `work` and `decision` as two children of one join, and `dateMoved`/`notMoved` need every child done. Probe: the Head cancels (or moves the date) and the late team stays silent; root stays at Onboarding/Preparation/WorkAndDecision with root.4 completed and root.5 at Escalation/LateTeams, on a form whose deadline is the old day one. MAPPING.md assumes this for a moved date, but not for a cancel.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json and compiler/chart.ts: let a join fire on the first child reaching a named end, withdrawing the others; until then, packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (**spawn**): never put a decision that ends or redirects the work in the same join as that work.
3. **skill, high**: Withdrawal during the parallel work, a minimum path, is not in paths/. The generated `teams-cancel-asked` was dropped as speculative: its undo answers are numbered root.1 to root.3, although three TeamSetup children were already spawned. The same answers as root.4 to root.6 end `cancelled`, so the chart is right and the path wrong. The drop is only recorded in logs/speculative.txt.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/simulate.ts, the `withdraw` branch: advance `spawned` by the spawn's planned children before numbering later ones. packages/fsm.process/docs/from-description-to-run/formalize3/check.sh: report a dropped path as a finding in RESULT.md.
4. **skill, medium**: One child process stands for three different teams: TeamSetup routes on `owner` (WhichTeam) to three unrelated branches and carries `laptop` and `contractFile` for every team; Escalation is likewise a switch on `part`. The expectations ask for three child types.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json (spawn) and writer/GUIDE.md: allow a spawn of several fixed processes with one join, and prefer it when the items are different work.
5. **skill, medium**: The Head of People is not told which teams are late: Escalate writes escalation.md with their names, but HeadDecides says only `not every team has confirmed` and shows no file.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: warn when a written file is read or displayed by no later step; pass the late teams as a parameter of the escalation.
6. **skill, low**: `next working day` became `after 1d` (declared as a departure): after a Friday, IT is asked on Saturday. The model already computes working days for sendAt and confirmBy, so a wait on a computed `at` could be explored.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (**wait**): show `at` a cell computed from the current time for a next-working-day wait, or say that rules have no clock.
7. **skill, low**: `complete` is AMBIGUOUS: its checks also pass on team-setup-attach-contract-contract-given.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/compiler/simulate.ts: give paths with children a visits check of 0 on the optional steps of each child, as the team-setup paths have.
8. **skill, low**: The writer's model checks share one draft folder: Answer 1 in LOG.md says `simultaneous runs overwrote each other`, and the variants were rerun one at a time.
   Fix: packages/fsm.process/docs/from-description-to-run/formalize3/check-model.sh: compile into a fresh temporary folder per call.
9. **scenario, low**: The real timers are absolute dates in 2027, so check.sh on the folder as delivered cannot end any path that reaches a wait; it needs the short.ts copies.
   Fix: evals/criteria.md C2: name the timer-shortened copies as the way to rerun Formalize3 folders.
