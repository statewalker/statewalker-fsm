# Evaluation: D3 / s1-purchase-request (alternative D, the compiler)

**Total 23 / 24. C9: not applicable** (no agent states).

Rerun by the evaluator on two fresh copies of the work folder, with a frozen copy of the skill's scripts. Six probe paths, four seeded faults and one recompile were run on further copies.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` on both copies: `valid: PurchaseRequest`, no warnings. The build succeeds (`8bd0a343…`). |
| C2 | 3 | 8 of 8 paths `PASS` on both copies. Every expected path is covered (table below). |
| C3 | 3 | All stages, the four people, the 1000 euro decision, the send-back loop and the two ends are in the chart. Nothing is invented: declines go to the source's own end `rejected`, and there is no agent or child process. "Their manager" addressed to a role is recorded as a departure. |
| C4 | 3 | Five `asks` addressed to roles; the amount is a rule on data (`process.fsm.json:478`); send-back carries `question` into the edit form (`:406`), which is pre-filled (`:432-436`). The only composite is the root, and it declares `orderNumber` (`:44-55`), which `Order` writes (`:626`). No phases, rightly, for six steps sharing one record. |
| C5 | 2 | Descriptions are imperatives and events are single facts. Two outcomes fall short: `ManagerReview` (`:226`) says "a question is recorded in question", which is false when the manager approves or rejects; it and `FinanceReview` (`:490`, "Finance's decision is approve or reject.") name a verdict no cell holds. |
| C6 | 3 | No handlers or trigger code: ordered CEL tables, one event per evaluation, no counters in the chart, no imports. The only loop goes through a person. `cases: ok (6 table leaves, 1243 cases)`. |
| C7 | 3 | The traces of copies a and b are the same for all 8 paths once run ids and times are normalised (end, steps, visits, children, files, vars, forms). One instance per run in both. Recompiling `model.json` gives identical `processes/`, `paths/` and `MAPPING.md`. |
| C8 | 3 | `logs/d/ops.log`: one `compile --check`, one `check.sh`, both clean the first time; no dead end. Wall 85 s, expert wait 13 s, machine time 72 s; 3 agent calls, $1.02. |

## Expectations

| expected | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` (exactly 1000 euros) | PASS |
| large, approved by both, ordered | `amount-check-above-threshold` | PASS |
| manager rejects | `manager-review-rejected` | PASS |
| finance rejects | `finance-review-rejected` | PASS |
| send back once, then approve | contained in `edit-request-edited`; also run alone as an evaluator's probe | PASS |
| send back twice, same question, second edit unchanged | `edit-request-edited` (`ManagerReview` 3 visits, `EditRequest` 2) | PASS |
| no agents, no child processes | none in the chart | met |

`edit-request-rejected`, `order-rejected` and `rejected` add the declines.

## Agent states, hierarchy, C9

There are no agent states, so there is no tier or effort to judge, no agent prompt with a "Where this state sits" section to quote, and no real-agent run.

## Evaluator's probes (chart behaviour)

All ended as decided:

- send back once;
- an edit raising 300 to 1500 euros, which then goes to finance;
- the manager declining the form, and finance declining it at 1000.01 euros;
- `financeThreshold: 200` sending 300 euros to finance;
- a blank and a missing question on "send back": the form is asked again with "Write the question the requester must answer.".

`check.sh` printed FAIL for the last probe only because the evaluator's path expected one visit of `ManagerReview`; each re-ask counts as a visit (3). The run ended `ordered`.

## Do the generated paths prove anything?

No `AMBIGUOUS` line: route, visits, forms and vars tell the paths apart. The path `rejected` has only a route, which is enough for it. Seeding faults into the chart shows where they are blind:

| seeded fault | paths | rule cases |
| --- | --- | --- |
| `>` made `>=` in `AmountCheck` | caught (3 paths do not end) | caught |
| the edit form no longer saves `why` | **missed, 8 of 8 PASS** | **missed** |
| the edit form's pre-filled values removed | **missed, 8 of 8 PASS** | **missed** |
| send back allowed without a question | missed, 8 of 8 PASS | caught |

- The generated edit changes only the first text field (`compiler/artifacts.ts:135`), so `vars.why` and the `forms` texts for `why` hold whether or not the edit is saved.
- Pre-filled values are never asserted.
- The five re-ask routes are run by no path (`unproved … Request:reask, …`), which the output says openly.
- Approving and rejecting answers carry a stray `"question": "Question 1"`: harmless, but not what a person would enter.

These are weaknesses of the checks. The delivered chart is right on each point.

## What the model could not express

- **One particular person.** "Their manager" became the role `manager`. The library can narrow a form to one actor, through `ctx.form`'s `to` (`src/core/context.ts`), but only for an actor already known, such as who answered an earlier form. The model has no field for it. The source also never says where the requester's manager is recorded, so a full answer needs a directory or a parameter.
- Nothing else the source asks is missing from the library or the model.

`RESULT.md` prints "Assumptions and ambiguities: None", yet the separate `orderer` role rests on an answer of kind `assume` (`who-orders`). It is shown only in the questions table, and the role has no `assumed` mark in `MAPPING.md`.

## Top three changes to D

1. **`compiler/artifacts.ts`** (`formAnswers`, line 135): on the first edit change every pre-filled field, not one text, and assert the pre-filled values when the form opens. This closes both faults that every layer missed.
2. **`writer/GUIDE.md`** (steps, `outcome`), backed by a lint in **`compiler/model.ts`**: an outcome must be true on every route out of the step, with "when …" for a fact only some answers produce, and must name a cell or the answer event that shows it. This is the point lost under C5.
3. **`model.schema.json`** with **`compiler/chart.ts`** (line 197): an optional `to` on a form step (the person who answered an earlier step, or an actor held in a parameter), compiled to `ctx.form`'s `to`. It would keep an edit with the person who made the request, and remove the departure when the manager is known. It needs a generated handler, so it costs the most.

Only the second would have raised this session's score.

## Findings

| target | severity | finding | fix |
| --- | --- | --- | --- |
| skill (D compiler) | medium | The edit path misses a lost edit and lost pre-filled values. | `compiler/artifacts.ts`: change 1 above. |
| skill (D guide) | medium | Two form outcomes are untrue on some routes or name no cell; nothing reports it. | `writer/GUIDE.md` and `compiler/model.ts`: change 2 above. The skill's own `SKILL.md` step 2 and 3 already have the rule; the guide does not. |
| skill (D schema) | low | A form cannot be bound to one person. | `model.schema.json`, `compiler/chart.ts`: change 3 above. |
| skill (D report) | low | An `assume` answer is reported as "Assumptions: None". | `compiler/compile.ts` (`--report`): list answers of kind `assume` under Assumptions. |
| skill (`scripts/trace.mjs`, `waits`) | low | With the `>=` fault, `check.sh` said "waits on nothing: PurchaseRequest/FinanceReview" while `inspect`, printed just below, showed the form `financeReview` open. The path had no answer for that form. | Report "waits on form financeReview, which the path does not answer" when a request is open. |

There are no `FRICTION:` lines to quote: this run has no skill session log, and the writer's only check run was clean (`logs/d/fix-transcript.txt`: "`check: ok` on the first run, with nothing left to fix").
