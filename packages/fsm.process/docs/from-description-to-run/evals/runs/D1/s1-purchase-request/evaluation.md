# Evaluation: D1, s1-purchase-request

Alternative D (the compiler). Total **23 / 24**; C9 does not apply (no agent states).

The generated process is correct, and every behaviour in the expectations works when run. One point is lost in the tests: the path said to repeat an unchanged edit actually changes the amount.

Everything was rerun with a frozen copy of the skill's scripts on two fresh copies (`a`, `b`), plus eight paths and four altered charts of the evaluator's own.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: PurchaseRequest`, no warnings. `cli build`: exit 0. |
| C2 | 2 | All 6 generated paths pass on both copies. They cover 5 of the 6 expected paths; the unchanged second resubmission is missing (below). |
| C3 | 3 | All five numbered stages, three manager outcomes, two finance outcomes, the threshold and both ends are in the chart. No agent or child process was invented. Declines go to `rejected`, an end the source names. |
| C4 | 3 | Five `asks` forms, each addressed to its role; the amount is a decision from data (`process.fsm.json:527`, `vars.amount > params.financeThreshold`). |
| C5 | 3 | Descriptions are imperatives, outcomes name cells, and each event states one fact. The root outcome is produced by `Order` or by a rejection. |
| C6 | 3 | No trigger code, only event tables. Rules read only the state's inputs, its form and `params`. The only loop goes through people. |
| C7 | 3 | All six trace files are byte-identical between `a` and `b`; ends, routes, visits and variables match. No children or output files. |
| C8 | 3 | 1 validate attempt, 2 check runs (the first failed on event names, fixed in one edit), no dead end. Machine time 77 s (95 s less 18 s for the expert); $1.06. |
| C9 | n/a | No agent states. |

## Expectations

| expected | result |
| --- | --- |
| small, approved, ordered | `ordered` passes, with the amount exactly 1000 |
| large, approved by both, ordered | `amount-check-above-threshold` passes (1500) |
| manager rejects | `manager-review-rejected` passes |
| finance rejects | `finance-review-rejected` passes |
| send back, edit, approve | `edit-request-edited` passes (two rounds); the edit form shows the question |
| same question twice, second resubmission unchanged | **not generated**; the evaluator's `same-twice` and `same-twice-reject` pass |
| no agents, no child processes | met |

`paths/edit-request-edited.json` resubmits 450 in the first edit and 1000 in the second. `MAPPING.md` and `RESULT.md` describe it as "the second round with the same answers", which is false.

The evaluator's other paths also pass: an edit that raises the amount above 1000 goes to finance, one that lowers it skips finance, an empty question is asked again, and declining works at `ManagerReview`, `EditRequest` and `Order`.

## Hierarchy and agents (C4)

- The process is flat: one root and six leaves. That suits it; no group of steps has a purpose of its own.
- The root has a description, an outcome and three declared outputs (`managerVerdict`, `financeVerdict`, `orderNumber`), each written by a leaf.
- There are no agent states, so there is no tier or effort to judge and no agent prompt or "Where this state sits" section to quote.

## Quality of the path checks

- Each path pins its route. All but `rejected` also pin visits, form texts and final variables. `check.sh` prints no `AMBIGUOUS` line for them.
- They catch a dropped `amount` write (`edit-request-edited` fails). The rules layer catches `>=` in place of `>`.
- They miss the edit form's pre-filled values: with `defaults` removed, all six still pass.
- 7 of 18 state and event pairs are never run, including `Order:rejected` and `EditRequest:rejected`.
- The paths come from the same model as the chart, so they cannot show that the model misread the source.

## What the model could not express

- **"Their manager"**: a real departure. The form goes to the role `manager`, not to the requester's own manager.
- **The reason an approved request is not ordered**: recorded as a departure, but wrongly. The engine keeps a decline's reason (`forms.<id>.reason`); only the compiler refuses it. The source does not ask for the reason; the owner called it ideal.
- The library lacks nothing else the source asks for.

## Top three changes to the compiler

1. **`compiler/artifacts.ts`** (and the wording in `compiler/routes.ts`): keep the repeated round unchanged when a decision's example value is filled in. This would have raised C2 to 3.
2. **`compiler/model.ts`** (and `writer/GUIDE.md`): make `--check` report an event sent to an end of another name. It caused the only failed check run. No score change here.
3. **`compiler/model.ts` and `compiler/chart.ts`** (and `writer/GUIDE.md`, `model.schema.json`): let a declined answer read `answer.reason`. This removes the false departure. No score change here.

## Findings

There are no `FRICTION:` lines, as this was not a skill session; the writer's transcript is quoted instead. Findings on the compiler use the target `skill`.

1. **skill, high**: the repeated round is not a repeat. The value for the `withinThreshold` branch (example 1000) is written into the last writer of `amount`, the second edit. Fix: change 1 above, and compare the two rounds before claiming "the same answers".
2. **skill, medium**: a decline's reason is refused. A model using it gets `answer rejected reads answer.reason, which the form does not have`. With the generated chart patched to read `forms.order.reason`, the run ended `rejected` with `notOrderedReason: "no"`. Fix: change 3.
3. **skill, medium**: `compile.ts --check` prints `model: ok` for `givenUp` sent to the end `rejected`; reproduced. Writer: "The event must carry the end's name, so I'll send `rejected` from those steps." Fix: change 2.
4. **skill, medium**: later declines are not run, because `coveringRoutes` skips a decline when another one already reaches the same end. Two of the three owner questions were about these declines. Fix in `compiler/routes.ts`: skip only when that step's own decline is covered.
5. **skill, low**: nothing checks a form's `defaults`. Fix: add a defaults check to the skill's path format (`scripts/trace.mjs`, `check.sh`) and generate it in `compiler/artifacts.ts`.
6. **engine, low**: `cli sequence` prints `again: FinanceReview —approved→ Order`, which is a forward step. Fix in `packages/fsm.process/src/definitions/scopes.ts`, `reachOrder`: call an edge a repeat only when its source is reachable from its target.
