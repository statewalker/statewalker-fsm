# Evaluation: s1-purchase-request, r3 (Formalize3 compiler)

Rerun on two fresh copies (`a`, `b`) with a frozen copy of the skill's scripts. `F` below is `processes/PurchaseRequest/process.fsm.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict processes`: `valid: PurchaseRequest`, rc 0, no warning. `cli build`: rc 0. |
| C2 | 3 | `check.sh` rc 0 on both copies, 12 of 12 PASS, no `AMBIGUOUS` line. Every expected path is covered (table below). |
| C3 | 3 | All five numbered steps and both ends are in the chart and quoted in `MAPPING.md`. "Their manager" goes to the `manager` role; this is declared as a departure. Declines end on the source's `rejected` end, which the rubric allows. No agent or child process is invented. |
| C4 | 3 | The five person steps are `asks`; the amount is a decision from data (`F:664-694`). No agent states, children or timers, and none are needed. The hierarchy is judged below. |
| C5 | 3 | Descriptions are imperative and outcomes name variables. `Review`'s outcome (`managerVerdict`, `F:234`) is written by its child `ManagerReview`. Two weak texts are in the notes. |
| C6 | 3 | There are only CEL event tables, no handler or trigger code. No increments or spawns. The one loop contains two people. `CheckAmount` ends in a catch-all `true`. |
| C7 | 3 | The summaries are the same apart from timings. All 12 `trace.json` files are equal after normalising times and folder names. One instance per run on both copies; no files are written. |
| C8 | 3 | 2 `Compile`, 1 `Check`, no repair round or dead end. 90 s machine time, 2 agent calls, $0.641 (`LOG.md`, `logs/metrics.json`). |
| C9 | n/a | No agent states. |

**Total: 24 / 24**

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` (1000, the boundary), `as-given` (350) | PASS |
| large, approved by both, ordered | `check-amount-above-threshold` (1001) | PASS |
| manager rejects | `manager-review-rejected` (`-2`: declined) | PASS |
| finance rejects | `finance-review-rejected` (`-2`: declined) | PASS |
| send back once, then approve | contained in `edit-request-edited` (two rounds); no generated path has exactly one round. My one-round probes pass. | PASS |
| send back twice, same question, unchanged the second time | `edit-request-edited` | PASS |

The requester sees the question (`F:606`) and the earlier values pre-filled (`F:632-636`; the rerun's form shows `item*: [A 27-inch monitor]`).

My six extra paths all end as expected, run with `CHECK_LAYERS=0` because of finding 3: an edit raising 900 to 1500 goes to finance, an edit lowering 1500 to 900 skips it, 1000.01 goes to finance, `financeThreshold: 500` with 600 goes to finance, send back then reject, and two rounds unchanged throughout.

## Hierarchy, tiers and prompts (C4)

- `Review` is a real region: the manager and requester loop. It has a description and an outcome. It keeps `question` local and declares the outputs its leaves write (`item`, `why`, `amount`, `rejectedBy`, `managerVerdict`).
- There are no agent states, so there are no tiers or efforts to judge and no "Where this state sits" section to quote.

## Are the path checks real?

I changed one thing at a time in the compiled chart and ran the unchanged generated paths.

| change | caught? |
| --- | --- |
| `>` becomes `>=` at the threshold | yes, by `cases.json` (`CASE FAILS … withinThreshold`) |
| the manager's form no longer shows the question | yes, two paths fail on `forms` |
| `EditRequest` loses its pre-filled values | **no**, 12 PASS |
| `params.financeThreshold` becomes the constant 1000 | **no**, 12 PASS |
| finance's form is addressed to `manager` | **no**, 12 PASS |

- The compiled chart is correct on all three uncaught points. The gap is in what the checks would notice, so it costs no score.
- The `-2` paths differ from their partners only in `vars` (`managerVerdict` or `financeVerdict` is `declined`). That is enough to tell them apart.
- `as-given` takes the same route as `ordered` and differs only in the amount (350 against 1000), so it adds little.
- `item` and `why` in `vars` are the same on most paths and distinguish little.

## Findings

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver.

1. **engine (trace checker), medium.** Paths cannot check who a form was for. `scripts/trace.mjs:63-68` records a form's id, message and default, not its addressee, so sending finance's form to the manager passes all 12 paths. Fix: record `e.request.addressee.roles` in `trace.mjs`, add a check for it, and have `compiler/simulate.ts` generate it.
2. **skill (compiler), medium.** Pre-filled values are never checked. `compiler/simulate.ts:309-337` collects only values shown in the message, so `editRequest#n` checks only the question. `trace.mjs` already matches a form's default. Fix: add the values of `form.defaults` to that form's checks.
3. **skill (compiler), medium.** A parameter's effect is not checked, and adding such a path breaks the case layer. No generated path sets `financeThreshold`. When I added one with 500, `cases.mjs` applied it to the generated case and stopped before any path: `expected withinThreshold, got aboveThreshold (amount=1000; financeThreshold=500)`. Fix: in `compiler/compile.ts` (the branch examples, about lines 485-516) put the defaults of the parameters `when` reads into each case's `vars`; then generate one path with a changed parameter in `compiler/routes.ts` and `compiler/artifacts.ts`.
4. **skill (model schema), low.** "Their manager" cannot be expressed. The engine can narrow a form to one actor when it opens (`ctx.form`'s `to`, `src/core/context.ts:282-290`), but the model has only roles. Fix: an optional actor field on a form step in `formalize3/model.schema.json`, compiled in `compiler/chart.ts`. The source gives no way to look the manager up, so the model would still need a parameter or a question to the expert.

## Notes that cost no point

- `CheckAmount`'s event descriptions are awkward ("The decision read the amount above financeThreshold.", `F:686`). "The amount is above the finance threshold." is the plain fact.
- `Review` can also end because the requester gives up. Its outcome names only `managerVerdict`, which then holds `sendBack`.

## What the model could not express

- Declared: the particular manager of the requester. This is the only departure, and it is an honest one.
- I found nothing else in the source that is missing.

## Top three changes to Formalize3

1. `compiler/simulate.ts`: check each form's pre-filled values (finding 2).
2. `compiler/compile.ts`: pin parameter values in the generated cases, then generate a path that changes a parameter (finding 3).
3. `model.schema.json` (with `compiler/chart.ts`): let a form name one actor (finding 4).

None would raise this score, which is already the maximum. The first two make the generated checks stronger; the third removes the one departure.
