# Evaluation: s1-purchase-request, f6 (Formalize3)

Total **24 / 24**. C9: n/a (no agent states). Everything was rerun on two fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `cli validate --strict`: `valid: PurchaseRequest`, no warning, exit 0. `cli build` on a fresh home: exit 0. |
| C2 | 3 | 12 of 12 paths PASS on both copies (`check.sh` exit 0). Every expected path is covered, see the table below. |
| C3 | 3 | All five numbered stages, the people, the threshold and both ends are in the chart. Declines go to `rejected`, an end the source names, so they are not inventions. "Their manager" is a declared departure (`MAPPING.md`, Departures). |
| C4 | 3 | People are `asks`, the amount is a CEL table (`process.fsm.json:687`), and there is no agent, child process or timer, as expected. See "Hierarchy". |
| C5 | 3 | Imperative descriptions, outcomes naming cells, one fact per event. `ManagerReview`'s outcome is produced by `Manager`. Two small gaps (findings 3 and 4). |
| C6 | 3 | No trigger or handler code. The event tables are CEL, `set` assigns values without increments, and the one loop goes through two people. |
| C7 | 3 | All 12 `*.trace.json` (steps, visits, vars, forms, children) and `summary.txt` are the same in both copies once run ids are masked. No children. Some `.txt` logs differ only in repeated status redraws. |
| C8 | 3 | `LOG.md`: 2 `Compile`, 1 `Check`, no fix round, no dead end. 76 s of machine time, $0.515, 2 agent calls, 1 question round. |
| C9 | n/a | No agent states. |

## Expected paths (C2)

| expected | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` (exactly 1000), `as-given` (320) | `ordered` |
| large, both approve, ordered | `amount-large` (1001) | `ordered` |
| manager rejects | `manager-rejected`; `manager-rejected-2` (declined) | `rejected`, `rejectedBy: manager` |
| finance rejects | `finance-rejected`; `finance-rejected-2` (declined) | `rejected`, `rejectedBy: finance` |
| send back once, then approve | contained in `edit-edited`, which goes round twice | `ordered` |
| send back twice, same question, second edit unchanged | `edit-edited` | `ordered`, `Manager` 3 visits, `Edit` 2 |

I added two paths by hand in a copy, and both pass: `zz-raised` (sent back once, edited from 900 to 5000, so finance is asked) and `zz-unchanged` (both edits resubmit the request unchanged).

## Hierarchy and primitives (C4)

- `ManagerReview` (`process.fsm.json:232`) is a real phase: the review and the edit form a loop and share `question`, declared on the composite. It has a description, an outcome and outputs (`item`, `purpose`, `amount`, `rejectedBy`, `managerVerdict`) that its leaves write.
- `Request`, `Amount`, `Finance` and `Order` are single steps at the root.
- `Edit` shows the question and pre-fills the last request (`edit-edited.txt`: "Your manager asks: Question 1", `item*: [A 27-inch monitor]`).
- The reopened manager form shows what was asked ("Edited to answer your question: Question 1").
- Agent states with tier and effort: none. There is no agent prompt, so no "Where this state sits" section to quote.

## Do the path checks tell anything?

`check.sh` printed no `AMBIGUOUS` line. I changed one thing at a time in copies:

| change | caught by |
| --- | --- |
| `>` to `>=` in `Amount` | the rules layer (`CASE FAILS ... small`); with `CHECK_LAYERS=0`, 4 paths `NOT ENDED` |
| default of `financeThreshold` 1000 to 1400 | the rules layer (`CASE FAILS ... large`); with `CHECK_LAYERS=0`, 3 paths |
| `Edit` no longer saves the amount | `edit-edited`, `edit-edited-asked-again` |
| `Edit` does not show the question | 3 paths |
| the manager's form does not repeat the question | `edit-edited`, `edit-edited-asked-again` |
| finance's reject sets `rejectedBy: manager` | `finance-rejected` |
| `Edit` no longer pre-fills the request | **nothing: 12 of 12 PASS, exit 0** |

- The checks are not vacuous. The one gap found is the pre-filled fields (finding 1).
- `as-given` and `ordered` take the same route and differ only in the amount. The steps of `edit-edited` are contained in `edit-edited-asked-again`.
- `Finance:reask` is the one unproved pair. `Finance`'s rules cover approve, reject and decline, so no valid answer should cause it.

## What the model could not express

- **The requester's own manager.** The review goes to the role `manager`, so anyone holding that role can answer. This is the only declared departure. The engine's chart has the same limit: `packages/fsm.process/src/definitions/requests.ts:333` says "the addressee names no actors in the chart: ctx.form's `to` does", and the generated library has no handlers.
- I found nothing else the source asks for that the library lacks.

## Findings

1. **skill, medium.** No path checks that a form reopened for edits is pre-filled: with `defaults` removed from `Edit`, everything passes. The requester would have to retype the whole request. `trace.mjs` already compares `forms` with the form's default, but `edit#1` and `edit#2` pin only "Question 1". Fix: `formalize3/compiler/artifacts.ts`: add each pre-filled value to the path's `forms` check of that opening.
2. **skill, low.** No generated path has an edit that changes the route: the edited amount goes from 320 to 1000, both small, so `Edit` to `Finance` never runs. It works (`zz-raised`). Fix: `formalize3/compiler/routes.ts`: where a loop rewrites a cell a later decision reads, add a route whose second value takes another branch.
3. **skill, low.** `MAPPING.md`'s Goals list only the root's outcome, so C5's check of the composite cannot be made from it. Fix: `formalize3/compiler/docs.ts:149`: a Goals row per phase, with the steps that produce its outcome.
4. **skill, low.** `ManagerReview`'s outcome does not say what holds when the requester gives up in `Edit`: `managerVerdict` stays `ask` and `rejectedBy` is `requester`. Fix: `formalize3/writer/GUIDE.md`, **phases**: the outcome covers every event that leaves the phase.
5. **engine, low.** `cli sequence` marks a forward step as a loop: `RESULT.md` has "again: Finance —approved→ Order". `packages/fsm.process/src/definitions/scopes.ts:1092` calls any transition to a state already seen in its breadth-first walk a return, and `Order` was seen through `Amount:small`. Fix: record a return only when the target can reach the source.

The work folder has no `FRICTION:` lines to quote.

## Top three changes to the compiler, its schema or the guide

No criterion lost a point, so these would make the result stronger, not raise the score.

1. `formalize3/compiler/artifacts.ts`: pin the pre-filled values of a reopened form (finding 1).
2. `formalize3/compiler/routes.ts`: a loop route whose edit changes a later decision (finding 2).
3. `formalize3/model.schema.json` and `formalize3/compiler/chart.ts`: let a form name one person from a parameter or cell, compiled to a handler that opens it with `ctx.form`'s `to`. This removes the one departure.

## Limits of this evaluation

- I saw the f5 evaluation of this scenario (24, with its findings) before I scored. Findings 2, 3 and 4 and the third change were already in it; I checked each against this folder. Its two medium findings (the threshold pinned from one side, the question not repeated to the manager) no longer hold here.
- `formalize3/` had uncommitted changes while I worked, so the compiler lines cited are those of the working tree. I did not recompile the model.
