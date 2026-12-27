# Evaluation: s1-purchase-request, f3 (Formalize3)

**Total 23 / 24. C9: not applicable (no agent states).**

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. The library was compiled from `model.json`; no session followed the skill, so there are no `FRICTION:` lines to quote.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`. The driver's strict run (`logs/validate-strict.txt`) says `valid: PurchaseRequest`. |
| C2 | 3 | 13 of 13 paths pass on both copies, and every expected path is covered (table below). |
| C3 | 3 | Every step, decision, person and loop of the source is in the chart. No agent and no child process. "Their manager" is a declared departure. The order step's `notPlaced` answer goes beyond the source but follows the owner's answer `order-not-placed`. |
| C4 | 3 | People are `asks` (Request, Review, Edit, Finance, Order), the threshold is an event table, and the edit form is pre-filled. See Hierarchy. |
| C5 | 2 | Descriptions are imperatives and each event states one fact. Outcomes do not hold on every exit: ManagerReview's "managerVerdict holds the manager's verdict on the request as last edited" (`process.fsm.json:204`) is false when the requester gives up; `edit-rejected` ends with `managerVerdict: "ask"`. |
| C6 | 3 | No handler code: CEL tables only, each reading its own form or declared inputs. The only loop goes through a person. `cases: ok (6 table leaves, 1754 cases, 11 from cases.json)`. |
| C7 | 3 | End, route, visits and final variables are the same on both copies for all 13 paths. No children and no files are made. |
| C8 | 3 | `LOG.md`: 2 compiles, 1 check run, 82 s of machine time, $0.458, 1 question round, no dead end. |

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` (1000), `as-given` (640) | `ordered` |
| large, approved by both, ordered | `threshold-above` (1500) | `ordered` |
| manager rejects | `review-rejected` | `rejected` |
| finance rejects | `finance-rejected` | `rejected` |
| send back, then approve | `edit-edited` (its first round) | `ordered` |
| send back twice with the same question, second resubmission unchanged | `edit-edited` | `ordered`, Review visited 3 times |

The send-back paths go round twice; there is no path with exactly one round. My own path below does one round and passes.

## Hierarchy and agent states

- `ManagerReview` is the only composite. It is a real region: the review and edit loop. It has a description, an outcome and declared outputs (`item`, `purpose`, `amount`, `managerVerdict`), each written by a leaf. `question` stays local to it.
- There are no agent states, so there is no tier, effort or "Where this state sits" section to judge.

## The path checks

`check.sh` printed no `AMBIGUOUS` line. I changed the chart on copies to see what the checks catch:

| change | caught? |
| --- | --- |
| `>` to `>=` in Threshold | yes: `CASE FAILS ... expected within, got above (amount=1000 ...)` |
| the manager's earlier question removed from Review's message | yes: `edit-edited` and `edit-edited-asked-again` fail |
| Edit's `defaults` removed | **no**: all 13 paths pass |

Two paths of my own also pass:

- 900 euros, sent back once, edited to 1000.01, then finance approves: `ordered`.
- Two different questions, both resubmissions unchanged, then the manager rejects: `rejected`, with the second question shown.

`as-given` repeats the route of `ordered` with another amount.

## What the model could not express

- **The requester's own manager.** Forms are addressed to roles only. The engine can name actors through `ctx.form`'s `to`, so this is a limit of the model, not of the engine.
- Nothing else the source asks for is missing.

## Top three changes to Formalize3

1. **Check pre-filled values.** `formalize3/compiler/simulate.ts` adds each form's evaluated defaults to the path's checks; the skill's `scripts/trace.mjs` must learn to read them.
2. **Outcomes true on every exit.** Say it in `formalize3/writer/GUIDE.md` and report violations in `formalize3/compiler/completeness.ts`. This is the one that would have raised the score (C5).
3. **A form for a particular person.** An addressee field in `formalize3/model.schema.json`, compiled in `formalize3/compiler/chart.ts`.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill | medium | Form defaults are not checked by any path. | `scripts/trace.mjs`, `formalize3/compiler/simulate.ts` |
| skill | medium | Outcomes are false on some exits (ManagerReview, Request, Edit). | `formalize3/writer/GUIDE.md`, `formalize3/compiler/completeness.ts` |
| skill | medium | A form cannot be addressed to one person. | `formalize3/model.schema.json`, `formalize3/compiler/chart.ts` |
| skill | low | No path takes an edited amount over the threshold, or asks a second, different question. | `formalize3/compiler/routes.ts`, `artifacts.ts` |
| skill | low | Order's extra `result` choice duplicates its decline; the owner's assumption behind it and the model's own event name are missing from `MAPPING.md`. | `formalize3/writer/GUIDE.md`, `formalize3/compiler/docs.ts` |
| skill | low | `as-given` repeats a covered route. | `formalize3/compiler/routes.ts` |
| skill | low | `Finance:reask` is always reported as unproved, with nothing to act on. | `scripts/routes.mjs` |

The full text of each finding is in `evaluation.json`.
