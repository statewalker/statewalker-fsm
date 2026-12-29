# Evaluation: s1-purchase-request, n2 (Formalize3)

Total **23 / 24**. C9 does not apply: the process has no agent states.

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. Five paths of the evaluator's own and seven deliberate faults, each in its own copy, tested the library and its checks further.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh`: `validate: ok; build: ok`; `logs/check/validate.txt`: `valid: PurchaseRequest`, no warnings. |
| C2 | 3 | 15 of 15 paths pass on both copies; every expected end and loop is covered (table below). |
| C3 | 3 | The five numbered steps, the three roles, the limit and both ends are in the chart. The additions are routes for declined forms, and a rejection at Order that the owner allowed (i5: "Whoever is ordering can reject the request with a reason"). The missing link to the requester's own manager is declared as a departure. |
| C4 | 3 | People are `asks` (Finance is an `approval`), the amount is a CEL decision, and there are no agents, children or timers, as expected. |
| C5 | 2 | Descriptions are imperatives and each event states one fact. Two outcomes are false on an event of their own state: Order's "rejection says why it was not ordered" when the form is turned down (`process.fsm.json:773` against `:906`), and Request's "what, why and amount hold the request" on `rejected`. |
| C6 | 3 | No trigger code, only CEL event tables, first match wins. `cases: ok (6 table leaves, 1730 cases, 11 from cases.json)`. Every loop passes through a person. |
| C7 | 3 | All 15 `*.trace.json` files are byte-identical between the copies. One instance per run and no files written, in both. |
| C8 | 3 | 3 `Compile`, 2 `Check`, 248 s of machine time, $1.478, 8 agent calls, no dead end. The first `Compile` led to a question for the owner, the third followed the one fix round. |
| C9 | n/a | No agent states, so there are no tiers, efforts or prompts to judge, and no "Where this state sits" section to quote. |

## Expectations

| expected | shown by |
| --- | --- |
| small, approved, ordered | `ordered` (1000 euros, exactly at the limit), `as-given` (300) |
| large, approved by both, ordered | `finance-approved-sets` (1001) |
| manager rejects | `review-rejected` |
| finance rejects | `finance-rejected` |
| send back once, then approve | `answer-left-open` (one send-back; the requester declines twice before editing) and the evaluator's `p-once` |
| same question twice, resubmitted unchanged | `answer-edited` (the second edit repeats the first) and the evaluator's `p-unchanged` |
| the requester sees the question | `answer#1` checks "Comment 1"; removing the question fails 3 paths |
| no agent, no child process | none |

The evaluator's own paths all end as expected: `p-once`, `p-unchanged`, `p-cross` (900 edited to 1100 goes to finance; Order shows "Finance adds: budget B"), `p-finreject-blank`, and `p-order-decline-large` (a large request approved by both ends `rejected` when the order form is turned down).

## Hierarchy

The chart is flat: six leaves under the root, which suits the source. The root has a description, an outcome and two declared outputs, `orderNumber` and `rejection`, both written by its leaves; the other variables are its cells.

## Do the path checks tell anything?

`check.sh` prints no `AMBIGUOUS` line. Seven faults were put into copies of the chart:

| fault | result |
| --- | --- |
| `>` changed to `>=` in Threshold | caught by the rules layer |
| Review no longer shows the question | caught, 3 paths fail |
| Answer no longer shows the question | caught, 3 paths fail |
| Order no longer shows the manager's note | caught, 10 paths fail |
| Order no longer shows finance's note | **missed, 15 of 15 pass** |
| Answer no longer saves an edited `why` | **missed, 15 of 15 pass** |
| Answer no longer pre-fills its fields | **missed, 15 of 15 pass** |

The library itself is right on the three missed points; the checks would not notice if a later change broke them. `ordered` and `as-given` take the same route and differ only in the amount. `check.sh` also reports `Finance:reask` as unproved; Finance's rules cover approve, reject and decline, so no answer was found that would reach it.

## What the model could not express

- **Which person answers.** A form goes to a role, so "their manager" and the owner's "nobody approves their own request" are asked in the messages and not enforced. This is the one declared departure, and it is a real one. The engine can name actors through `ctx.form`'s `to`; the model has no field for it.
- Nothing else in the source is missing from the library.

## Findings

`LOG.md` is the driver's table and has no `FRICTION:` lines, so the support comes from the review files and the reruns. The target `skill` stands for the Formalize3 compiler, its schema and the writer's guide.

1. **high** (skill) The writer's guide fixes where a declined form goes: 'an approver declining rejects (the reject's end)'. The first model followed it, so an approver leaving their own request to someone else, as the form told them to, killed it. That contradicts the owner's i2 ('Silence never approves, rejects or closes a request') and cost the only fix round (logs/review-1-bounds.json, high). Order still carries the rule: turning the form down ends an approved request as rejected (process.fsm.json:906), after both approvals on a large one (rerun: evaluator's path p-order-decline-large).
   Fix: formalize3/writer/GUIDE.md (line 41, 'Every form has one answer with declined: true'): a decline is not a verdict. When the owner says silence decides nothing, or the form has an explicit reject, send the decline back to the same step; use the source's non-success end only when the source or the owner says a decline ends the work.
2. **medium** (skill) Three readers' findings that Order's decline ends an approved request with no reason were ranked medium, so they never reached the writer, although a Fix round was already running and the fix is one transition. The fault shipped as 'worth an issue'.
   Fix: formalize3/compiler/review.ts:156 (sorted) and processes/ReviewPart/prompts/Sort.md: when a round goes to the writer anyway, send the medium findings too, or those two or more readers report on the same state.
3. **medium** (skill) Generated sample texts are the same for every form ('Comment 1' from the manager and from finance), so checks on them prove little. Fault put into a copy: finance's note removed from the Order message; 15 of 15 paths still pass, because finance-approved-sets looks for 'Comment 1' and the manager's note supplies it.
   Fix: formalize3/compiler/routes.ts (sample, line 82, base text at line 106): put the step or role in the sample ('Finance comment 1'), so that a forms check names one source.
4. **medium** (skill) The edit rounds change only `what` and `amount`, and nothing checks the pre-filled fields. Two more faults pass 15 of 15: Answer no longer saving an edited `why`, and Answer without its `defaults`. No generated path edits an amount across the 1000 euro limit either; the evaluator's own path (900 edited to 1100) goes to finance correctly.
   Fix: formalize3/compiler/routes.ts: in a loop through a form with `defaults`, change every defaulted field in the first edit and check the defaults shown; add one path whose edit takes the other branch of a later decision that reads the edited cell.
5. **medium** (skill) Order's outcome says 'rejection says why it was not ordered', but on a decline it holds 'The requester, by turning the order down', which is no reason. Request's outcome ('what, why and amount hold the request') is false on its own `rejected` event.
   Fix: formalize3/compiler/completeness.ts: check a leaf's outcome against every event it sends, the declined one included; or have GUIDE.md ask for outcomes true on every event.
6. **low** (skill) RESULT.md lists as 'Open, each worth an issue' two findings the Fix round had already resolved (the decline of Review and Finance), because the report joins the open findings of every round.
   Fix: formalize3/compiler/review.ts:208 (reviewReport): mark an open finding whose state the writer changed later as 'state changed since, not read again', or have the last round close it.
7. **low** (skill) The model can address a form to a role only, so 'their manager', and the owner's rule that nobody approves their own request, are sentences in the messages. The departure is declared. The engine can name actors through ctx.form's `to` (src/definitions/requests.ts:335), but the model has no field for it.
   Fix: formalize3/model.schema.json and compiler/chart.ts: an optional addressee on a form (named actors held in a cell, or 'not the person who answered <step>'), compiled to a handler that calls ctx.form with `to`.

## The three changes that matter most

1. `formalize3/writer/GUIDE.md`: a decline is not a verdict (finding 1).
2. `formalize3/compiler/review.ts`: send medium findings when a fix round runs anyway (finding 2).
3. `formalize3/compiler/completeness.ts`: check each leaf's outcome against every event it sends (finding 5).

Only C5 lost a point. Changes 1 and 2 would each have removed the false outcome at Order, and change 3 catches both, Request's too. The path-check gaps (findings 3 and 4) cost no point here, but they are the weakness most likely to hide a real fault: fix them in `formalize3/compiler/routes.ts`.

## Note on independence

While looking for the output format, the evaluator saw the first part of the evaluation of run n1 for this scenario (its scores and fault table). The scores above rest on n2's files and reruns; three of the faults tried here (the question in Review, the saved `why`, the pre-filled fields) were suggested by that table.
