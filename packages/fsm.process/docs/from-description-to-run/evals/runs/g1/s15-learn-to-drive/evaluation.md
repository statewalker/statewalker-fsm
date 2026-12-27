# Evaluation: s15-learn-to-drive (g1, Formalize3)

**Total: 19 of 24. C9: pass.**

## How it was rerun

`check.sh` on the delivered library cannot finish most paths: the driving test is booked for 2029 and the chart holds a real timer until then. I stopped that run after its first results and did what the compiler's own check does: `formalize3/compiler/short.ts` makes a copy whose waits pass at once, and a second one for the 23 paths a deadline ends. Both were made from each of two fresh copies, `a` and `b`, and run with a frozen copy of the skill's scripts. I also ran four small paths of my own.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` prints `valid: LearnToDrive, PrepareTrack` with no warning, and the build succeeds, on every copy. `--strict` is clean too (`logs/validate-strict.txt`). |
| C2 | 2 | Seven of the eight expected paths are covered and pass: straight through (`driving`), eyesight not met (`eye-test-not-eligible`), theory failed (`prepare-track-theory-retest-date-theory-date-fits-twice`), driving test failed (`driving-retest-date-driving-too-soon-once`), certificate expired (`driving-date-certificate-ended-once`), documents missing (`driving-ready-driving-rearranged`, `driving-result-test-not-completed`) and Pass Plus (`insurance-discount-driving`). **Too young is not covered**: every path has the birth date 2008-05-12. On the unmodified library the two `apply-age-cancelled` paths are `NOT ENDED … waits on nothing: LearnToDrive/ApplyLicence`. |
| C3 | 2 | Nearly complete: residence, eyesight, DVLA, ages with the PIP exception, both ways to apply, practice rules, two-part theory test, 2-year certificate checked at every new test date, residence before the test, eyesight failure with revocation, 15-fault mark, complaint and court appeal, automatic or own licence application, Pass Plus. The five out-of-scope rows are justified. **One gap**: the wait after a failed test can be avoided by rearranging the new one (probe below). |
| C4 | 2 | Persons are forms, rules are CEL tables, practice and theory are parallel children, waits are timers, and results come back through shared files. Both agent states fit their tier. **The hierarchy is weak**: 29 children directly under the root, two phases only. |
| C5 | 2 | Descriptions are imperatives and events mostly name one fact. Several outcomes only say that something 'is known' (`Eligibility`, `RulesMet`, `LapsedTests`), and `Eligibility` does not output its verdict. After a lapse the root outcome can be read as true on a cancelled run (probe below). |
| C6 | 3 | Every rule is a declarative table, first match wins, no custom code or imports. Spawn keys carry the visit. Agent calls are bounded at 3; every other loop has a person in it. Layer 2 found only 10 redundant tests. |
| C7 | 3 | All 104 scripted paths (81 waits, 23 deadlines) pass on both copies. End, steps, visits, child counts, variables and final files are identical for every path. `check.sh` exits 1 on the waits copy only because of the `AMBIGUOUS driving` line. |
| C8 | 2 | 4 `Compile` (validate attempts), 2 `Check` runs, no dead end. Machine time 1705 s (28 min), 4 agent calls, $5.19, 2 question rounds (`LOG.md`). |
| C9 | pass | `real-driving` and `check-car-car-usable` with `claude`, waits shortened: both `ended (driving)`, one call for each agent state. |

## C9: what the agents wrote

- `RevisionPlan`: `revision-plan.md` has both headings, the two pass marks (43 of 50, 44 of 75) and the source's books, kits and click rules. It meets its outcome.
- `CheckCar`: `car-check.md` judges the car usable and lists what the learner did not say (four wheels, smoke-free, self-parking) under `To check or fix`, as the brief asks. It meets its outcome.

## Agent states

| State | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `LearnToDrive/DrivingTest/CheckCar` | normal | medium | Yes: judges a free description against rules |
| `PrepareTrack/Theory/RevisionPlan` | normal | medium | Yes: short writing |

`Where this state sits`, from the real run's `agent.CheckCar.1.json`:

> - Process LearnToDrive — Take one learner in Great Britain from checking that they may drive to driving on their own. Expected outcome: drivingResult is passed and the learner may drive on their own; else the learner stopped or may not hold a licence.
> - Inside LearnToDrive › DrivingTest — Choose the car, then book and take the driving test until it is passed. Expected outcome: drivingResult holds the result of the driving test.
>   - variable `theoryExempt` = false; variable `certificateUntil` = "2029-03-10"; variable `certificateNumber` = "123456789"

The context comes from the ancestors, not from hand-written text. The certificate cells are noise for a car check.

## Probes

| Path | Result |
| --- | --- |
| Fail on 2028-01-10, rebook for 2028-02-10, rearrange to 2028-01-11 | Accepted; ends `driving` |
| Driving test booked for 2020-01-10 | Accepted; ends `driving` |
| Pass lapses after 2 years, then the learner stops | Ends `cancelled` with `drivingResult` = `passed` |
| Born 2013-05-12, delivered timers | Correct: waits in `ApplyAge` until 2029-02-12 and can be cancelled |

## Path checks

Of the 104 scripted paths, 83 pin route, visits, forms, files, variables and children. Twenty end early and pin route, visits and variables; `cancelled` pins its one-step route only. The weak ones are named in the findings below.

## What the model could not express

- Calendar months and years: 6 months are 182 days, 2 years are 730 days.
- Working days without Sundays and public holidays: the learner counts them.
- Keeping one track running when the other's process fails.
- A cancel with more than one end: losing the right to learn while the tracks run ends `cancelled`, not `notEligible`.
- A form that says which child stopped, and why.
- A cancel message that differs by step (not declared by the writer).

## Top three changes

1. `formalize3/compiler/completeness.ts`: report a date or limit check that another route to the same reader avoids (C3).
2. `formalize3/compiler/completeness.ts`: report root steps that share a cell and stand in no phase, and a root with too many loose children (C4).
3. `formalize3/compiler/simulate.ts` (with `short.ts`): compare a wait's computed date with the run's start, so an age wait gets an example that really waits (C2).

## Findings

1. **skill, high**: The retest rule can be bypassed. After a failed driving test, RebookDriving goes through DrivingRetestDate (10 working days), but DrivingReady:drivingRearranged goes to BookDriving, which goes straight to DrivingDate. My probe failed the test of 2028-01-10, rebooked, rearranged to 2028-01-11 and ended driving. The theory test has the same shape: TheoryReady:theoryRearranged and TheoryResult:theoryCancelled go to BookTheory, not to TheoryRetestDate. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: a limit that starts at an event (a failure) holds on every later route that sets the same cell, so send a rearranged date back through the same check. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a decision that guards a cell when another step writes that cell and reaches the same reader without passing the decision.
2. **skill, high**: The root is a flat list of 29 children with only two phases, Eligibility and DrivingTest. The nine steps that get the provisional licence and the fifteen steps after the pass have no composite, although LicenceFirstWeek, LicenceReminder, LicenceArrival and ProvisionalAwaited all write provisionalLicence, and the Pass Plus certificate steps share passPlusCertificate. The guide already asks for a phase per stage whose steps share a cell; no check noticed. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: a FIX finding when consecutive root steps share a written cell and stand in no phase, or when a process has more than about 12 loose children; name the steps to group.
3. **skill, high**: No generated path has a learner who is too young, and the two ApplyAge paths cannot pass on the delivered library. Every path uses the birth date 2008-05-12 (model.json:745), so applyFromAt is 2024-02-12: the timer fires at once. On the unmodified library apply-age-cancelled and apply-age-cancelled-asked-again are NOT ENDED at ApplyLicence; they pass only in the copies short.ts makes, which replace the computed date with 1500 ms. RESULT.md reports 104 passing paths and does not say the waits were shortened for all of them. With a birth date of 2013-05-12 the delivered chart waits correctly (applyFromAt 2029-02-12). *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/simulate.ts: evaluate a wait's `at` cell against the run's start; when it is already past, drop a path that acts during the wait, or carry back an example that puts it in the future. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/short.ts: shorten only timers still in the future. Say in RESULT.md that paths ran with shortened timers.
4. **skill, medium**: A pass that lapsed is still recorded as a pass. LapsedTests sets only tracks, so drivingResult stays passed. My probe let the pass lapse, then stopped at ChooseCar: the run ended cancelled with drivingResult = passed, which the root outcome reads as 'may drive on their own'. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: a route that undoes a result clears the cell that holds it. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts: report a cell named in the root outcome that a loop back leaves at its success value.
5. **skill, medium**: The stop form shows one process-wide message at every waiting step. A learner waiting to reach 15 years 9 months (ApplyAge) and one waiting for the driving test (DrivingDay) both read 'Practice and theory stop at once', although neither track is running (process.fsm.json:1242 and 3278, from model.json:3468). *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json: let cancel.message be set per step or phase. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts (withdrawAsk): use it. Until then, tell the writer in writer/GUIDE.md that the message must be true at every step that waits.
6. **skill, medium**: A booked date is not checked against today or the failed test. My probe booked the driving test for 2020-01-10 and the run ended driving. The generated paths do the same in small: court-appeal-appeal-settled fails on 2029-03-10 and rebooks 2029-03-10 while claiming 10 working days. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md: a date a person books is refused when it is not after the date it replaces. packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts: give the second visit of a date form a later sample.
7. **skill, low**: Some path checks tell little. driving also passes on five other paths (AMBIGUOUS). Three pairs have the same route and visits, for example apply-pass-plus-driving and apply-pass-plus-driving-2, which differ only by an answer and a decline. No path checks the practice rules' inputs or the theory scores where they are used (14 NEEDED lines). Prepare:childFailed has no path. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/artifacts.ts: add the child's visits for each child to the shortest path, and mark a declined twin by its form's status.
8. **skill, low**: TrackProblem tells the learner that a track stopped and lists every track under way, not the one that stopped. The writer contested the finding as a departure, but the parent knows each child's end. *Fix:* packages/fsm.process/docs/from-description-to-run/formalize3/compiler/chart.ts: let the join's events set a cell with the keys and ends of the children that stopped, for the next form's message.
9. **engine, medium**: A child that fails makes the parent leave the spawn at once, so the other track's open step stops too. The owner asked that the other tracks keep running. The writer worked around it for the only agent step (PlanProblem) and declared the rest. *Fix:* Let a spawn state the rule for a failed child: keep the others and report at the join.
10. **scenario, low**: 'Too young' reads as a path to an end, while the source only gives the age from which one may apply. Waiting until then is the better reading. *Fix:* expectations.md: say that a wait until the age is reached, with a way to stop, meets it.

There are no `FRICTION:` lines to quote: the log is written by the driver. `skill` stands here for the compiler, its schema and the writer's guide.
