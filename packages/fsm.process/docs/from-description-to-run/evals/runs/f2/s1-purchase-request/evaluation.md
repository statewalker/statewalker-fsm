# Evaluation: s1-purchase-request, f2 (Formalize3)

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. **Total: 23 / 24. C9: n/a (no agent states).**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `valid: PurchaseRequest`, no warning, and `build: ok` on both copies. The session's `--strict` run is also clean (`logs/validate-strict.txt`). |
| C2 | 3 | 12 of 12 generated paths PASS on both copies. All expected ends are covered. Small order: `ordered`, `as-given`. Large order: `amount-above-threshold`. Manager rejects: `manager-review-rejected`. Finance rejects: `finance-review-rejected`. Send back twice with the same question, second edit unchanged: `edit-edited`. No generated path approves after a single send-back; `edit-edited` contains that round, and my own path `p-once` passes. |
| C3 | 3 | All five numbered sentences and both ends are in the chart. The threshold is strict: `vars.amount > params.financeThreshold`, default 1000 (`process.fsm.json:616`), and 1000 goes to `Order`. Finance cannot send back. No agent, child process or extra end was invented. "Their manager" is a role, declared as a departure. Declined forms go to `rejected`, an end the source names. |
| C4 | 3 | Four person steps are `asks` with an addressee; the amount is a data decision. `Review` is a real phase: it holds the review and edit loop, keeps `question` local, and declares `item`, `purpose`, `amount` and `managerVerdict` as outputs its leaves write (`process.fsm.json:202-287`). The edit form shows the question and is prefilled (`:537`, `:563`). There are no agent states, so no tier, effort or prompt to judge. Minor: `Amount` lists the parameter `financeThreshold` among its input variables, without a schema (`:605-609`). |
| C5 | 2 | Descriptions are imperatives and each event states a fact. Two weak spots. (1) `Review`'s outcome, "managerVerdict holds the manager's verdict on the request as last edited" (`:204`), already holds after a send-back, so it does not say the review is finished; in `edit-rejected` the phase ends with `managerVerdict: "sendBack"`. (2) "The manager did not approve the request." (`:444`, `:452`) is also true of a send-back. |
| C6 | 3 | All rules are CEL tables with one event per answer and no handler code or counters. Blank text is asked again. The only loop goes through people. |
| C7 | 3 | All 12 traces are identical between the copies once run ids are normalised; every run has one instance (no children) and the build hash is the same. |
| C8 | 3 | 2 `Compile` (validate attempts), 1 `Check`, no dead end, no repair round. 74 s machine time, $0.437, 2 agent calls, 1 question round with 3 answers. |
| C9 | n/a | No agent states. |

## Expectations

| Expectation | Result |
| --- | --- |
| Four person steps, three manager outcomes, finance approve/reject | met |
| > 1000 to finance, ≤ 1000 to ordering | met, tested at 450, 1000 and 1500 |
| Loop: the requester sees the question, then the manager again | met; the manager also sees the earlier question |
| Ends and minimum paths | met; a single send-back only inside the double one |
| No agents or sub-processes | met |
| Robustness: same question twice, unchanged second edit | met (`edit-edited`) |

## My own checks

Extra paths, all PASS: `p-once`, `p-edit-crosses-up` (450 edited to 1500, then finance), `p-edit-crosses-down` (1500 edited to 900, no finance), `p-reject-after-sendback`, `p-param` (threshold 100).

Mutated charts, run with the layers off so only the paths judge:

| Mutation | Result |
| --- | --- |
| `>` becomes `>=` | caught, 4 paths NOT ENDED |
| `Edit` no longer writes `amount` | caught, 2 paths FAIL |
| the edit form no longer shows the question | caught, 3 paths FAIL |
| the edit form is no longer prefilled | **not caught, 12 of 12 PASS** |

Path checks are otherwise specific. There is no `AMBIGUOUS` line: verdict variables separate a reject from a decline (`financeVerdict: "reject"` against `"unanswered"`). `ordered` and `as-given` take the same route and differ only in the amount (1000 and 450).

`FinanceReview:reask`, reported as "unproved ... on a covering route", cannot be reached by an answer: a missing decision and an unknown one are both refused by the form schema (`value.decision is required`; `value.decision must be one of "approve", "reject"`).

## What the model could not express

- **The requester's own manager.** The form goes to the role `manager`. The library's chart addressee has the same limit, but `ctx.form`'s `to` can name actors (`src/definitions/requests.ts`), so handler code could do it; the model has no way to ask for it.
- Nothing else the source asks is missing. The rename of `givenUp` and `orderDeclined` to `rejected` is a compiler choice: the chart's event for a requester giving up is the same as for a rejection. `RESULT.md` shows it; `MAPPING.md` does not.

## Top three compiler, schema or guide changes

1. **`formalize3/compiler/artifacts.ts`**: add each form's evaluated `defaults` to the path's `forms` check. `trace.mjs` already compares a form's default as well as its message.
2. **`formalize3/writer/GUIDE.md`** (with a check in `compiler/completeness.ts`): a phase's outcome must be false while its loop is still going, and must hold on each exit. Here: "managerVerdict is approve, or the request is rejected". This is the change that would have raised C5.
3. **`formalize3/model.schema.json`** (with `compiler/chart.ts`): let a form name a particular person from a parameter or cell, compiled to a handler using `ctx.form`'s `to`. This removes the only departure.

## Findings

| Target | Severity | Finding | Fix |
| --- | --- | --- | --- |
| skill (Formalize3) | medium | Generated paths do not pin form defaults; removing the edit form's prefill passes all 12. | `compiler/artifacts.ts`: include evaluated `defaults` in `forms`. |
| skill (Formalize3) | medium | `Review`'s outcome already holds after a send-back. | `writer/GUIDE.md`, phases; check in `compiler/completeness.ts`. |
| skill (Formalize3) | medium | A form cannot be addressed to one person ("their manager"). | `model.schema.json` and `compiler/chart.ts`. |
| skill | low | The checker lists `FinanceReview:reask` as unproved though the form schema refuses every answer that could cause it. | `scripts/routes.mjs`: leave out `reask` where the rules cover every answer the schema accepts. |
| skill (Formalize3) | low | Events renamed to the end's name are not in `MAPPING.md`. | `compiler/docs.ts`: show the model's event beside the sent one. |
| skill (Formalize3) | low | The loop's edit never crosses the threshold (450 to 1000), so no generated path shows the decision reading an edited amount into finance. | `compiler/routes.ts`: when a loop rewrites a cell a later decision reads, let the edit select the other branch. |

No `FRICTION:` lines exist to quote: the driver writes `LOG.md`, and its "What the writer said" entries are empty.
