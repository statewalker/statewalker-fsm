# Evaluation: s14-dismissal, run g1 (Formalize3)

Total **18 / 24**. C9: not applicable (no agent state).

| Id | Score | In one line |
| --- | --- | --- |
| C1 | 3 | `valid: DismissalCase`, no warning; the build succeeds |
| C2 | 1 | all 74 generated paths pass, but they cover 9 of the 13 minimum paths |
| C3 | 1 | every stage and person is there; two faults on what follows a warning and on the ends |
| C4 | 2 | right primitives; a flat root of 32 leaves around 3 phases |
| C5 | 2 | good goals; false values recorded on a decline, nine facts sent as one event |
| C6 | 3 | declarative rules, no loop without a person |
| C7 | 3 | 74 of 74 paths identical on two fresh copies |
| C8 | 3 | 2 compiles, 1 check, no dead end, 852 s of machine time, $2.17 |

## How it was rerun

Frozen copies of the skill's scripts and of `formalize3/compiler`; two copies of the work folder without `.home` and `logs/check`.

A plain `check.sh <copy>` cannot finish this library: the generated answers carry dates in 2027 (`paths/decide-dismissal-notice-chosen.json`: `"until": "2027-02-01"`), and the waits are real. I stopped that run after 2 passes and did what `formalize3/check.sh` does: `short.ts <copy> <short copy> waits`, then `deadlines`, and `check.sh` on each short copy. The library's rules are unchanged; only the timers are shortened.

| copy | waits shortened | deadlines shortened |
| --- | --- | --- |
| a | 67 PASS, 0 other | 7 PASS, 0 other |
| b | 67 PASS, 0 other | 7 PASS, 0 other |

I also wrote six paths of my own (outside the work folder) for what the generated ones leave out. All six ended as I had written them.

## Scores and evidence

### C1: 3
`cli validate`: `valid: DismissalCase`; `validate: ok; build: ok`. The checker's lint has two advisory lines, which are not validator warnings: `PlanReturn.helpPlanned` and `HoldMeeting.meetingHeld` each join two facts.

### C2: 1

| minimum path (`expectations.md`) | generated path | covered |
| --- | --- | --- |
| informal talk | `talk-informally-retained` | yes |
| warning, then improvement | `offer-appeal-not-appealed` | yes |
| warnings, then dismissal | none | **no** |
| first and final warning | none with `severity: serious` | **no** |
| gross misconduct | `dismissed` | yes |
| illness, return | `release-report-report-released` | yes |
| illness, dismissal | `route-ground-illness-ground-dismissed` | yes |
| automatically unfair reason | `decide-gross-notice-chosen` | yes |
| appeal succeeds | `set-notice-contract-notice` | yes |
| appeal rejected | `decide-appeal-decision-upheld` (a warning, not a dismissal) | yes |
| notice of one week | none: 0, 1 and 23 months appear only with a summary dismissal, `noticeWeeks` 0 | **no** |
| notice of a week a year | `set-notice-statutory-notice` (30 months, 2 weeks) | yes |
| notice of 12 weeks | none: no path has more than 30 months | **no** |

9 of 13 is 69 %: at least half, under three quarters.

- The compiler proposed the warnings-then-dismissal path and dropped it: `path route-ground-other-ground-route-stage-dismissal-stage dropped: not realizable by the generated data (RouteStage sends warningStage, not dismissalStage)` (RESULT.md, Notes). It stayed a note, because `dismissalStage` is counted as covered through illness.
- `"severity": "serious"` occurs in no path and not in `cases.json`.
- The behaviour itself is right. My paths gave 12 weeks at 150 months after two warnings, 11 weeks at 143 months, and 1 week at 23 months after one "first and final" warning.

### C3: 1
Present and right: the grounds and severities; investigation and response before any gross-misconduct decision; support before an illness dismissal, with the employee seeing the report first; the unfair-reason check with legal advice; accompaniment and copied notes; suspension on full pay unless the contract allows otherwise; the longer of two notices; the appeal to a manager. The number of warnings was asked, not invented. The change of 1 January 2027 is named in Out of scope.

Faults, a point each:
1. **A final warning for gross misconduct is not final.** `RouteStage` tests `ground == "conduct" && severity == "gross"` before the last-chance branch and never reads `lastWarning` there. An employee warned for gross misconduct who does not improve comes back to `DecideGross`, which offers another "final" warning or dismissal without notice. My path `x-gross-warned-then-summary` got two final warnings, then `closing.md`: `notice in weeks: 0`. The source allows no notice only for the gross misconduct itself.
2. **Six expected ends became two, and a dismissal can end `cancelled`.** Closed without action, improved, overturned on appeal and stopped as unlawful all end `retained`, with `outputs: []` and no closing record. Dismissed with and without notice share `dismissed`. Declining `SettlePay`, or `DecideAppeal` on a dismissal, ends `cancelled` after `dismissal.md` told the employee that they are dismissed (`settle-pay-cancelled`; my `x-dismissal-appeal-manager-declines`).

Smaller, not deducted: "employee status" is dropped from the right to written reasons without a note; adjustments lead straight to the meeting, with no time to see whether they help; `dismissal.md` does not give the reason, and says "You can ask for a written statement" even when the reasons go out unasked.

### C4: 2
People are `asks`, routes are data decisions, times are timers (`AllowTime`, `AwaitImprovement`, `AwaitNoticeEnd`, deadlines on the employee's forms), files are written by code. Nothing in the source needs a child process.

Hierarchy: `IllnessSupport`, `Meeting` and `Appeal` are real phases, each with a description, an outcome and outputs its leaves write. The rest is flat: 32 leaves at the root. The warning (`DecideWarning`, `Warn`, `SendWarning`, `AwaitImprovement`, `ReviewImprovement`) and the dismissal (`CheckReason` to `GiveReasonsUnasked`) are stages of the source sharing cells, and have no phase. The model declares only the three, so this is the writer's choice, not a dissolved phase.

Agent states, tiers, prompts: none. The expectations allow an agent ("may") and do not require one, so there is no "Where this state sits" section to quote.

### C5: 2
Descriptions are imperatives and most outcomes are checkable. Gaps:
- A decline records a decision nobody took: `DecideAppeal` declined sets `appealVerdict` to `"upheld"`; the three `Decide…` forms set `decision` to `"noAction"`; `CheckReason` sets `reasonVerdict` to `"unsure"`; `HoldMeeting` sets `attendance` to `"absent"`.
- Nine events (`improved`, `decisionOverturned`, `reasonUnfair`, …) are all renamed `retained` (`logs/data.txt`), so the event no longer names its fact.
- Two event descriptions join two facts (see C1).

### C6: 3
Rules are CEL tables over the state's own form and variables, sending one event at a time. Every loop passes through a person. No handler code, no spawn keys, no imports.

### C7: 3
All 74 paths have the same end, the same normalized trace, the same number of runs (1) and the same `.md` files in both copies.

### C8: 3
`logs/metrics.json`: `Compile` twice, `Check` once, two writer calls (365 s and 243 s), one round of eight questions, no findings sent back.

### C9: not applicable
No agent state, so no real-agent run.

### The path checks
Not vacuous: `check.sh` printed no `AMBIGUOUS` line for the generated set, and each path pins its route, visits, forms, files and variables. Two limits:
- They are derived from the model, so they prove the library matches the model and cannot see a wrong rule. Fault 1 of C3 passes everything.
- Sample texts are fixed per field, so stories do not hold together: the illness path tells the employee of "Nine late arrivals in six weeks".

## What the model could not express

Declared departures: qualified advice ("usually", "should") as a fixed order; the Acas Code named without its steps; the 5 working days for a companion told, not enforced, as there is no calendar of working days. All three are fair.

Not declared, and missing from the library: the employee-status condition; a result telling the four `retained` cases apart; a record of a case closed without dismissal. The schema can express all of these.

Nearly beyond the model: a date to a timer needs a 200-character CEL expression, repeated five times.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill (Formalize3) | high | The path generator misses a branch reached only on a later round of a loop, and boundary values nested in a `set`; the dropped path stays a note. | `formalize3/compiler/routes.ts`: unroll a loop until the cell a decision reads changes, and give every leaf of a nested ternary a witness at its edge (24 and 144 months), on a route where the cell is used. `formalize3/compiler/compile.ts`: report as `COVER` a dropped path whose combination no kept path has, and an enum value a rule tests that no path takes (`serious`). |
| skill (Formalize3) | high | Four results with different consequences share one end with no output. | `formalize3/writer/GUIDE.md`, **ends**: an end undone on appeal, one stopped as unlawful and one closed with nothing to do are distinct. `formalize3/compiler/completeness.ts`: `ASK` when three or more differently named events lead to one end with empty outputs. |
| skill (Formalize3) | high | A decline after the irreversible step ends `cancelled`, and a decline records a verdict nobody gave. | `formalize3/writer/GUIDE.md`, **form**: after an effect the process cannot take back, a decline is asked again or goes on. `formalize3/compiler/completeness.ts`: refuse a declined answer whose `set` gives the value of another answer. |
| skill (Formalize3) | medium | The writer ordered `grossStage` before the last-chance branch, so a final warning is not final; no check can see it. | `formalize3/writer/GUIDE.md`, **decision**: for a decision reached again round a loop, walk the second round and put the branch reading the loop's cell first. |
| skill (Formalize3) | low | Root of 32 leaves; warning and dismissal stages have no phase. | `formalize3/compiler/completeness.ts`: `FIX` when a run of steps outside any phase shares cells no other step reads. |
| engine | low | Generated paths hold fixed future dates, so `check.sh` on the delivered folder hangs on its waits. | `formalize3/compiler/artifacts.ts`: write dates relative to the start, or say in `RESULT.md` that the paths run on the `short.ts` copies. |
| scenario | low | "Appeal upheld" can mean that the appeal succeeds or that the decision stands. | `expectations.md`: "appeal succeeds and appeal fails". |

There is no session log of the skill's kind, so there are no `FRICTION:` lines to quote.

## Top three changes

1. `formalize3/compiler/routes.ts` (with `compile.ts`): later loop rounds and nested boundaries. Raises C2 from 1 to 3.
2. `formalize3/writer/GUIDE.md` and `formalize3/compiler/completeness.ts`: distinct ends by consequence, no cancel after the irreversible step, no false verdict on a decline. Raises C3 and C5.
3. `formalize3/writer/GUIDE.md`, **decision**: check the order of branches on the second round. Raises C3.
