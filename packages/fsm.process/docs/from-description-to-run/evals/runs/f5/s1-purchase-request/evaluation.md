# Evaluation: s1-purchase-request, f5 (Formalize3)

Total **24 / 24**. C9: n/a (no agent states). Everything was rerun on two fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `validate --strict`: `valid: PurchaseRequest`, no warning. `check.sh`: `validate: ok; build: ok`. |
| C2 | 3 | 12 of 12 paths PASS on both copies. Table below: every expected path is covered. |
| C3 | 3 | All five numbered stages, the four people, the threshold and both ends are in the chart. Nothing is invented: declines go to the source's `rejected` end. "Their manager" is a declared departure. |
| C4 | 3 | People are `asks`, the amount is a CEL table, no agent and no child process. See "Hierarchy". |
| C5 | 3 | Imperative descriptions, outcomes naming cells, one fact per event. Two wording gaps (findings 4 and 5) leave no outcome false. |
| C6 | 3 | No trigger or handler code. The tables are pure CEL, `set` assigns values with no increments, and the only loop goes through two people. |
| C7 | 3 | The 12 traces (route, visits, vars, forms, files, children) are the same in both copies once ids and times are masked; one instance per run. |
| C8 | 3 | 2 `Compile` and 1 `Check`, no `Fix`, no dead end. 76 s of machine time, $0.437, 2 agent calls, 1 question round. |
| C9 | n/a | No agent states. |

## Expected paths (C2)

| expected | path | result |
| --- | --- | --- |
| small, approved, ordered | `as-given` (450), `ordered` (exactly 1000) | `ended (ordered)` |
| large, both approve, ordered | `amount-large` (1500) | `ended (ordered)` |
| manager rejects | `manager-rejected`; `manager-rejected-2` (declined) | `ended (rejected)`, `rejectedBy: manager` |
| finance rejects | `finance-rejected`; `finance-rejected-2` (declined) | `ended (rejected)`, `rejectedBy: finance` |
| send back once, then approve | contained in `edit-edited`, which goes round twice | `ended (ordered)` |
| send back twice, same question, second edit unchanged | `edit-edited` | `ended (ordered)`, `Manager` 3 visits, `Edit` 2 |

No generated path goes round exactly once and then approves. I wrote three such paths by hand, and all pass: `once-then-approve`, `once-raised-over` (edited from 900 to 1000.5, so finance is asked) and `once-then-reject`.

## Hierarchy and primitives (C4)

- `ManagerReview` (`process.fsm.json:234`) is a real phase: the review and the edit form a loop and share `question`, which is declared on the composite. It has a description, an outcome and outputs (`item`, `why`, `amount`, `rejectedBy`, `managerVerdict`) that its leaves write.
- `Request`, `Amount`, `Finance` and `Order` stand at the root, which suits single steps.
- `Edit` shows the question and pre-fills the last request (`edit#1: Your manager asks: Question 1`).
- Agent states with tier and effort: none. There is no agent prompt, so no "Where this state sits" section to quote.

## Do the path checks tell anything?

`check.sh` printed no `AMBIGUOUS` line. I changed one thing at a time in copies. The first four ran with the layers off, so only the paths could catch them.

| change | caught by |
| --- | --- |
| `>` to `>=` in `Amount` | 4 paths, `NOT ENDED` at `Finance` |
| `Edit` no longer saves the amount | `edit-edited`, `edit-edited-asked-again` |
| `Edit` does not show the question | 3 paths |
| finance's reject sets `rejectedBy: manager` | `finance-rejected` |
| default of `financeThreshold` 1000 to 1400 (layers on) | **nothing: 12 of 12 PASS** |

- The checks are not vacuous, but the threshold's value is pinned only from below (examples 1000 and 1500).
- No generated path goes from `Edit` to `Finance`: the edited amount goes from 450 to 1000, both small.
- `as-given` and `ordered` take the same route and differ only in the amount. `edit-edited` is contained in `edit-edited-asked-again`.
- `Finance:reask` is taken by no path (the `unproved` note).

## What the model could not express

- **The requester's own manager.** The review goes to the role `manager`, so anyone holding it can answer. This is the only declared departure. The engine can address one person, but only from a handler: `requests.ts:333` says "the addressee names no actors in the chart: ctx.form's `to` does". The generated library has no handlers.
- The library lacks nothing else the source asks for.

## Findings

1. **skill, medium.** The threshold's value is not pinned from above: with the default at 1400, all 12 paths and both layers pass. Fix: `formalize3/writer/GUIDE.md`, **decision**: also ask for an example just above the threshold (1001).
2. **skill, medium.** After an edit the manager's form does not repeat the question or say the request was edited (trace of `edit-edited-asked-again`, `manager#3`: "Purchase request: **A standing desk (edited)** for 1000 euros"). The guide asks for it ("one reached again after a question or a send-back shows that question too"), and no check holds the writer to it: `completeness.ts:733` has the comment "a send-back into a form that does not show why" with no check under it. Fix: write that check in `formalize3/compiler/completeness.ts`, for a form reached again by a loop too.
3. **skill, low.** No path has an edit that changes the route. Fix: `formalize3/compiler/routes.ts`: where a loop rewrites a cell a later decision reads, add a route whose second value takes another branch.
4. **skill, low.** `MAPPING.md`'s Goals list only the root's outcome, so C5's check of the composite cannot be made from it. Fix: `formalize3/compiler/docs.ts`: a Goals row per kept phase.
5. **skill, low.** `ManagerReview`'s outcome does not say what holds when the requester gives up in `Edit`, though `rejectedBy` is one of its outputs. Fix: `formalize3/writer/GUIDE.md`, **phases**: the outcome covers every event that leaves the phase.
6. **skill, low.** `LOG.md` shows nothing of the writer's own `kit/check.mjs` runs ("Model 1:" is empty), so C8 counts only the driver's steps. Fix: `evals/harness/run-f3.mjs`: count and log them.

The work folder has no `FRICTION:` lines to quote.

## Top three changes to the compiler, its schema or the guide

No criterion lost a point, so these would make the result stronger, not raise the score.

1. `formalize3/writer/GUIDE.md`: a threshold gets examples on both sides, at 1000 and at 1001 (finding 1).
2. `formalize3/compiler/completeness.ts`: write the missing check for a form reached again that does not show why (finding 2).
3. `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`: let a form name one person from a parameter or cell, compiled to a handler that opens it with `ctx.form`'s `to`. This removes the one departure.

## Limits of this evaluation

- I saw the scores and first finding of the f4 evaluation of this scenario before scoring. The threshold gap was its finding; I reproduced it here.
- The current scripts run more rule cases than the session's (1045 against 355); the results are the same.
