# Evaluation: D4, s1-purchase-request (alternative D, the compiler)

Everything was rerun on two fresh copies with a frozen copy of the skill's scripts. No files outside this folder were changed.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate.txt`: `valid: PurchaseRequest`, no warnings; `validate: ok; build: ok` on both copies. |
| C2 | 3 | 8 of 8 generated paths pass and cover every expected path (table below). |
| C3 | 3 | All five numbered steps and both ends are in the chart (`MAPPING.md:9-15`, `:34-35`) and nothing is invented. Declines go to `rejected`, an end the source names. |
| C4 | 3 | Five `asks`, each addressed to its role; one data decision (`vars.amount > params.financeThreshold`). No agent and no child process, as expected. |
| C5 | 2 | Descriptions are imperatives and each event states one fact. But `AmountCheck`'s outcome is a routing rule, not a fact that holds when the state is done: "A request with amount above financeThreshold goes to finance; any other to the order." (`process.fsm.json`). |
| C6 | 3 | CEL tables only, no handwritten code and no counters in the rules. The one loop has a person in it. Blank answers are asked again (probed below). |
| C7 | 3 | The 8 `*.trace.json` files are identical between the copies once ids and times are masked; one instance and no children in every run. |
| C8 | 3 | `LOG.md`: 1 validate attempt (`compile.ts --check`), 2 writer check runs, 81 s machine time, $0.91, no dead end. |
| C9 | n/a | No agent states. |

**Total: 23 / 24**

## Expectations

| Expected | Result |
| --- | --- |
| Small, approved, ordered | `ordered` PASS, with the amount exactly 1000 |
| Large, approved by both, ordered | `amount-check-above-threshold` PASS |
| Manager rejects | `manager-review-rejected` PASS |
| Finance rejects | `finance-review-rejected` PASS |
| Send back once, then approve | Contained in `edit-request-edited` PASS, which goes round twice. My own single-round probe also passes. |
| Same question twice, second edit unchanged | `edit-request-edited` PASS: `managerReview` opens 3 times, ends `ordered` |
| Requester sees the question | `Your manager asks: Question 1`; the form is pre-filled with the request |
| No agents, no child processes | Met |

## C4: hierarchy, tiers and prompts

The chart is flat: a root and six leaves. No group of steps needs a composite. The root has a description, an outcome and three declared outputs (`managerVerdict`, `financeVerdict`, `orderNumber`), each written by a leaf. There are no agent states, so there is no tier or effort to list and no "Where this state sits" section to quote.

## Extra probes (all pass)

- An edit from 450 to 1500 then goes to finance; an edit from 1500 to 900 skips it.
- 1000.01 goes to finance; `financeThreshold: 5000` lets 1500 skip it.
- "Send back" with a missing or blank question, a blank reason and a blank order number are each asked again with a message.
- A decline by the manager or by finance ends `rejected`.

## Path checks

`check.sh` prints no `AMBIGUOUS` line, and every path pins its route. I changed the chart on a copy to test the checks:

| Change to the chart | Caught? |
| --- | --- |
| `>` made `>=` in `AmountCheck` | Yes, 3 paths fail |
| The question removed from the edit form | Yes |
| The edit form's pre-filled values removed | **No, all 8 paths pass** |
| Finance's message reworded without "The manager approved", same data | Fails, though no data is missing |

- The `"ask"` check on `editRequest` and the `"approve"` check on `financeReview` match the fixed words "Your manager **ask**s" and "The manager **approve**d". They test wording, not data.
- 5 of 18 pairs (the re-asks) are run by no generated path; `check.sh` reports them as `unproved`.
- No generated path moves the amount across the threshold in an edit.

## What the model could not express

- **"Their manager"**: the form goes to the `manager` role, not to that requester's own manager. This is a real limit of the model, and it is recorded.
- **The reason for a decline**: recorded as impossible ("Declining a form carries no fields to record a reason from"), **but this is wrong**. `chart.ts:123` compiles `answer.reason`. On a copy of the model I added a `stopReason` cell with `"set": {"stopReason": "answer.reason"}` on `Order`'s decline; it compiled, and `order-rejected` ended with `stopReason: "Declined on a generated path."`. The source does not ask for a reason, so C3 loses nothing; the owner's answer did want one, "ideally".
- The source asks for nothing else that the library lacks.

## Findings

The run has no `FRICTION:` lines (it is not a skill session), so none are quoted. The `skill` target below means the D compiler, its schema and its guide.

1. **Medium, skill: the writer is not told that a decline carries a reason.** It recorded a false departure and dropped a wish of the owner. Fix: in `writer/GUIDE.md` (**form**) and in the description of `declined` in `model.schema.json`, say that a declined answer may use `answer.reason` in `set` and `reason`, with an example.
2. **Medium, skill: a decision's outcome restates its routing.** This is the only lost point. Fix: in `writer/GUIDE.md` (**decision**), ask for a fact, for example "The approved request is known to be above financeThreshold or within it."; have `compiler/model.ts` flag a decision outcome that says "goes to".
3. **Medium, skill: generated form checks miss pre-filled values and match fixed words.** Fix: in `compiler/simulate.ts:88-96`, compare the message with its fixed text removed, and add the values of the form's `defaults` to the check.
4. **Low, skill: no path runs a re-ask or an edit that crosses the threshold.** Fix: in `compiler/routes.ts` and `artifacts.ts`, add a blank-answer round for forms with `require`, and an edit that changes a value a later decision reads.
5. **Low, skill: generated answers are unrealistic.** Approve and reject answers carry `question: "Question 1"`, which no rule reads. Fix: in `baseAnswer` (`compiler/artifacts.ts`), leave out optional fields the chosen answer does not use.
6. **Low, skill: the second review does not show the manager their own question.** `managerReview#2` shows only the item, amount and reason for buying. Fix: in `writer/GUIDE.md`, say that a form reopened after a send-back shows what was asked (an optional read, `question?`).
7. **Low, skill: a generated case relies on the parameter's default.** A path with `financeThreshold: 5000` stops the check: `CASE FAILS PurchaseRequest/AmountCheck ... expected aboveThreshold, got withinThreshold (amount=1500; financeThreshold=5000)`. Fix: in `compiler/compile.ts:135-140`, write the default of each parameter the decision reads into the case.

## Top three changes to the compiler, schema or guide

Only the first would have raised this score; the other two would make the result better or better tested.

1. `writer/GUIDE.md` (and a check in `compiler/model.ts`): a decision's outcome is a fact, not a route. C5 from 2 to 3.
2. `writer/GUIDE.md` and `model.schema.json`: document `answer.reason` on a decline.
3. `compiler/simulate.ts`: check pre-filled values, and ignore matches on a form's fixed text.
