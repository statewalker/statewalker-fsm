# Evaluation: s1-purchase-request, f0 (Formalize3)

**Total 23/24.** C9: n/a (no agent states). Everything was rerun with a frozen copy of the skill's scripts on two fresh copies, plus four probe paths written by the evaluator.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `valid: PurchaseRequest`, no warnings. |
| C2 | 3 | All 5 minimum paths and the robustness path are covered and pass; 10 of 10 generated paths pass (table below). |
| C3 | 3 | Every source sentence is in the chart: Request, ManagerReview with three outcomes, Edit → ManagerReview, `vars.amount > params.financeThreshold` (process.fsm.json:483, default 1000), FinanceReview without send-back, Order. No agent or child process invented. Declines go to `rejected`, an end the source names; the requester's and orderer's were asked to the expert. "Their manager" is declared as a departure. |
| C4 | 3 | Five people's steps are `asks` addressed to their roles; the amount is a rule on data; no timers, children or agents, and the source asks for none. Edit shows the question and pre-fills the old values. No composite beyond the root, which suits six steps; the root declares `orderNumber`, written by Order. |
| C5 | 2 | Descriptions are imperatives and events name one fact. But the outcomes of ManagerReview (:226) and FinanceReview (:495) name a verdict and a decision that no cell holds, and that do not exist when the form is declined. |
| C6 | 3 | Only CEL event tables, no handlers or imports. Rules read their own form, or `amount` and the threshold. The one loop goes through people. `cases: ok (6 table leaves, 1327 cases)`. |
| C7 | 3 | Same ends, traces and checks on both copies, one instance per run. With run ids removed, the only output differences are repeated status lines in five `.txt` logs. |
| C8 | 3 | LOG.md: 2 `Compile`, 1 `Check`, no fix round, 79 s machine time, $0.494, one round of 3 questions. The writer's own `--check` runs are not logged, so they are not counted. |
| C9 | n/a | No agent states, so there are no tiers, efforts or agent prompts to judge or quote. |

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| small, approved, ordered | `ordered` | ended (ordered) |
| large, approved by both, ordered | `amount-above-threshold` | ended (ordered) |
| manager rejects | `manager-review-rejected` | ended (rejected) |
| finance rejects | `finance-review-rejected` | ended (rejected) |
| send back, then approve | `edit-edited` | ended (ordered) |
| send back twice, same question, second resubmit unchanged | `edit-edited` | ended (ordered); ManagerReview visited 3 times |

`edit-edited` covers both send-back expectations: it sends back twice, and there is no path with a single send-back. It also ends on an amount of exactly 1000, which pins `>` against `>=`.

Evaluator's probes, all ended (ordered): both resubmits unchanged; an edit raising 900 to 1000.01, which then went to finance; a blank question, asked again with "Write the question you are sending the request back with."; a blank order number, asked again.

## The path checks

Routes, visits, form texts and variables are pinned, and check.sh prints no `AMBIGUOUS` line. Two pairs still have identical checks: `manager-review-rejected` / `-2` and `finance-review-rejected` / `-2` (reject against decline). `rejected` pins its route only, which is enough for one step.

## What the model could not express

- **The requester's own manager.** Declared as a departure. The engine can do it (`ctx.form`'s `to`, src/core/context.ts:288); the model and declared `asks` cannot.
- Nothing else the source asks is missing from the library.

## Top three changes to Formalize3

1. `compiler/completeness.ts` (and the `outcome` bullet of `writer/GUIDE.md`): report a form outcome naming an answer no cell holds. This is the only change here that would have raised the score (C5, 2 → 3).
2. `compiler/artifacts.ts` and `compiler/simulate.ts`: make reject and decline paths distinguishable. Better checks; no score change.
3. `model.schema.json` and `compiler/chart.ts`: let a form address one actor from a cell or parameter. Removes the departure; no score change.

## Findings

1. **skill, medium.** C5: two step outcomes name facts no cell holds. ManagerReview: "The manager's verdict is approve, reject or ask" (process.fsm.json:226) writes only `question`; FinanceReview: "Finance's decision is approve or reject" (:495) writes nothing. Both are also false when the form is declined, which leaves no verdict or decision. After the run, a rejection by the manager and one by finance leave the same kind of data; only the trace tells them apart. No check reported this.
   *Fix:* formalize3/compiler/completeness.ts, beside `outcome-route` (l.308-318): a FIX finding for a form step whose outcome names an answer field (`verdict`, `decision`, `choice`) that no answer `set`s into a cell, or that a declined answer leaves unset. formalize3/writer/GUIDE.md, `outcome` bullet: say it for person forms with an example (`managerVerdict`, set by the declined answer too), or word the outcome by what holds on every answer.
2. **skill, medium.** Two pairs of generated paths have identical checks: manager-review-rejected / -2 and finance-review-rejected / -2 (same expect, route, visits, forms and vars; only the answers differ). Nothing pins that -2 went through the decline rule rather than the reject rule. check.sh stays silent because trace.mjs exempts pairs whose traces are described the same.
   *Fix:* formalize3/compiler/artifacts.ts and simulate.ts: emit a check that names the answer's status (or the cell set by the declined answer, see the C5 fix), or fold the decline into a rules-layer case in processes/cases.json, which today has no declined case. scripts/trace.mjs `ambiguous` (l.327): report equal-trace pairs with different answers as a note.
3. **skill, medium.** The one departure is a limit of the model, not of the engine. The model says it "can only address a role", so any manager can answer for any requester. The engine can address one actor: ctx.form's `to?: Actor` (src/core/context.ts:288) and RequestAddressee.actors (src/definitions/requests.ts:35). Declared `asks` refuse actors (requests.ts:332-333), and the compiler emits only declared asks.
   *Fix:* formalize3/model.schema.json: an optional `form.to` naming a parameter or cell that holds the actor; formalize3/compiler/chart.ts: compile such a form to a handler calling ctx.form with `to`; then drop "their manager" from the departures examples in writer/GUIDE.md.
4. **skill, low.** On the manager's second review the form shows the edited request but not the question it answers (process.fsm.json:277; edit-edited.txt, ManagerReview/2). The manager must remember what they asked. The source does not ask for it, so no point is lost.
   *Fix:* formalize3/writer/GUIDE.md, form `message`: a form reached again after a send-back shows the earlier question or notes, read as optional (`"question?"`).
5. **skill, low.** Generated answers are unrealistic: approvals and rejections carry `question: "Question 1"`, finance's rejection says "Please change the part named here." though finance never sends back, and both send-back rounds use "Question 1", so the path cannot show that Edit gets the latest question.
   *Fix:* formalize3/compiler/artifacts.ts: in baseAnswer/answerValue leave out optional fields the chosen answer neither requires nor reads; drop the default comment (l.256-257, 377-378) unless the answer has a `reason`. Add a send-back round with a different text.
6. **skill, low.** The re-ask of an incomplete answer is in the chart but no path takes it (`unproved ... 5 of 18 pair(s)`: Request, ManagerReview, Edit, FinanceReview, Order `:reask`). The evaluator's probes with a blank question and a blank order number passed, and the form showed the message.
   *Fix:* formalize3/compiler/routes.ts: one generated path per process giving a blank `require`d field, then a full answer.
7. **scenario, low.** expectations.md does not say what a decline by the requester or the orderer should do, though every form can be declined. The library ends `rejected` for both, on the expert's answers.
   *Fix:* scenarios/s1-purchase-request/expectations.md: state that a decline ending `rejected` is accepted.

There are no `FRICTION:` lines to quote: LOG.md is the driver's, and the writer's notes in it are empty.
