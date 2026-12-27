# Evaluation: f1 / s1-purchase-request

Formalize3 output (`model.json` compiled to the library). I reran it with a frozen copy of the skill's scripts on two fresh copies, `a` and `b`, and added three probe paths and three mutated libraries of my own.

| C | score | evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` in both copies; `cli validate --strict`: `valid: PurchaseRequest`, no warnings. |
| C2 | 3 | 10/10 PASS in both copies, and every expected path is covered (table below). |
| C3 | 3 | All five source steps, the three-way verdict, the edit loop, the 1000 euro limit and both ends are in the chart and in `MAPPING.md`. No agent, child process or extra end is invented. The buyer role and the declines follow the expert's answers. "Their manager" as a role is a disclosed departure. |
| C4 | 2 | People are `asks`, the amount is a rule on data, and no child or agent is used. `ManagerReview` is a real region (review and edit loop, sharing `question`) with a description and an outcome, but its outcome names `managerVerdict` (process.fsm.json:204) and its `outputs` (:245-273) do not declare it. |
| C5 | 3 | Descriptions are imperatives, outcomes name cells, and each event is one fact. `Review` sets `managerVerdict` on every answer, the decline included (:432-434), so the phase's outcome is produced by its child. The root's outcome comes from `Order` or a refusal. Minor: the outcomes of `Request` and `Order` do not hold on a decline. |
| C6 | 3 | Rules only, no handler code. They read `forms`, `vars` and `params`; `set` assigns, never increments. The one loop has people in it. |
| C7 | 3 | All 10 `*.trace.json` files are byte-identical between `a` and `b` (ends, visits, variables, forms). No children and no files. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile`, 1 `Check`, no dead end; 82 s machine time, $0.542, 2 agent calls, 1 question round. The writer's own `kit/check.mjs` runs inside `Model` are not recorded, so they are not counted. |

**Total 23/24. C9: n/a**, no agent states. So there is no tier or effort to judge and no "Where this state sits" section to quote.

## Expected paths

| expectation | path |
| --- | --- |
| small, approved, ordered | `ordered` (exactly 1000) |
| large, both approve, ordered | `amount-above-threshold` (1500) |
| manager rejects | `review-rejected` |
| finance rejects | `finance-rejected` |
| sent back, then approved; and sent back twice with the same question, resubmitted unchanged | `edit-edited`: `edit#2` repeats the stored values, `Review` is visited 3 times, ends `ordered` |

`edit-edited` covers the single send-back only as part of its two rounds; my probe `raise-in-edit` ran a single one.

## Path checks

- No `AMBIGUOUS` line on the session's paths. Route, visits and `vars` pin each path; the decline twins (`review-rejected-2`, `finance-rejected-2`) differ by the verdict `unanswered`.
- Some `forms` checks test fixed wording, not data: `approve` in `finance#1` and `order#1`, `ask` in `edit#1` and `edit#2`.

| mutated library | result |
| --- | --- |
| `>` changed to `>=` in `Amount` | caught by the rules layer: `CASE FAILS ... expected withinThreshold, got aboveThreshold` |
| Finance's message reworded, same data | 3 correct paths fail: `forms finance#1: nothing containing "approve"` |
| `Edit`'s `defaults` removed | not caught, 10/10 pass |

## My probes (all pass)

- `reask-question`: missing question, blank question and blank order number are each asked again with the message; ends `ordered`.
- `boundary-above`: 1000.01 goes to finance.
- `raise-in-edit`: 450 raised to 1500 in the edit goes to finance after the manager approves.

The rules layer counted 1201 cases on my full copies and 407 in the session's log and on my partial copies. It passed both times; I did not trace the cause.

## What the model could not express

- **The requester's own manager**: any holder of the role can answer. This is the only declared departure. The engine supports it through `ctx.form`'s `to`; the model's schema does not.
- **Anything the library lacks that the source asks**: nothing else.

## Top three changes

1. `formalize3/compiler/chart.ts` (with a check in `completeness.ts`): a phase declares the cells its outcome names. This is the point lost under C4.
2. `formalize3/compiler/simulate.ts`: `forms` checks come from interpolated values and cover `defaults`.
3. `formalize3/model.schema.json` (with `compiler/chart.ts` and `writer/GUIDE.md`): `form.to` for one particular person.

Changes 2 and 3 improve the proof and the fidelity; they would not have changed this score.

## Findings

There are no `FRICTION:` lines to quote: `LOG.md` is written by the driver.

1. **skill, medium.** C4: ManagerReview's outcome is 'managerVerdict holds what the manager decided...' (process.fsm.json:204), but its declared outputs are only item, why and amount (:245-273). The verdict is written by the leaf Review (:343) and never declared by the phase, so it does not flow up; logs/scopes.txt calls it 'local Review'. Cause: the compiler exports a cell from a phase only when a step outside the phase reads it, and no check compares a phase's outcome with its outputs.
   Fix: formalize3/compiler/chart.ts, composite() (the `outs` loop, about l.732-755): also add each cell written inside the phase that the phase's outcome names. Add a finding in formalize3/compiler/completeness.ts for a phase outcome naming a cell that is neither its output nor its input.
2. **skill, medium.** The generated `forms` checks mix run data with the form's fixed wording. finance#1 and order#1 expect 'approve' and edit#1/edit#2 expect 'ask', but those match the template text ('The manager approved...', 'is approved', 'Your manager asks:'), not a value shown. Proof: rewording Finance's message to 'Purchase request passed by the manager:' fails 3 correct paths (forms finance#1: nothing containing "approve"). Conversely, deleting Edit's `defaults` leaves all 10 paths passing, so nothing pins that the requester sees the request to edit.
   Fix: formalize3/compiler/simulate.ts l.265-282: collect the values of the message's interpolated parts only, not every variable whose text occurs in the whole message. Also evaluate `defaults` and check them; if the path format cannot see pre-filled values, add that to .claude/skills/fsm-process-from-description/scripts/trace.mjs.
3. **skill, medium.** The one departure ('Their manager' is any holder of the manager role) is a limit of the model, not of the engine: ctx.form's `to` narrows an addressee to named actors (src/core/context.ts:283, src/definitions/requests.ts:34-37). As built, any manager can decide any request, including their own. Same finding as in f0; still open.
   Fix: formalize3/model.schema.json, $defs/form: an optional `to` naming the cell or parameter that holds the actor. formalize3/compiler/chart.ts: compile it to a call with `to` (declared asks refuse actors, requests.ts:332-333). Then drop 'their manager' from the departures bullet of formalize3/writer/GUIDE.md.
4. **skill, low.** Both send-back rounds of edit-edited ask the same 'Question 1'. This covers the robustness path, but no path shows that Edit gets the latest question rather than the first.
   Fix: formalize3/compiler/artifacts.ts: give another send-back path two different questions and pin each in edit#1 and edit#2.
5. **skill, low.** No path takes a re-ask ('unproved ... 5 of 18 pair(s)'). The rules layer does produce reask cases, and my probe (missing question, blank question, blank order number) re-asked with the message and ended `ordered`. Finance:reask is listed although the rules layer produced no such case.
   Fix: formalize3/compiler/routes.ts: one path per process with a blank required field followed by a full answer.
6. **skill, low.** On the second review the manager sees the edited request but not the question it answers (process.fsm.json:376; form review#2). The source does not ask for it, so no point is lost.
   Fix: formalize3/writer/GUIDE.md, `message`: a form reached again after a send-back shows the earlier question, read as optional ("question?").
7. **scenario, low.** expectations.md does not say how a decline by the requester or the buyer should end. The library sends both to `rejected`, as the expert answered.
   Fix: scenarios/s1-purchase-request/expectations.md: say that a decline ending `rejected` is accepted.
