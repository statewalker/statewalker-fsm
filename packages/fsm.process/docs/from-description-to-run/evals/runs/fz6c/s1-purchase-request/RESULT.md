# RESULT

Every path passed (`verified` = true): 10 of 10. No outside system is involved and no state is agent work.

## Check summary (`logs/check/summary.txt`)

```
MAPPING.md: ok
PASS       decline-edit (rejected)
PASS       decline-fill-in (rejected)
PASS       decline-order (rejected)
PASS       ordered-above-threshold (ordered)
PASS       ordered-within-threshold (ordered)
PASS       rejected-by-finance (rejected)
PASS       rejected-by-manager (rejected)
PASS       same-question-twice (ordered)
PASS       send-back-without-question (rejected)
PASS       sent-back-then-finance-declines (rejected)
```

## Paths

| path | end | what it runs |
| --- | --- | --- |
| `decline-edit` | `rejected` | sent back, then the requester declines the edit |
| `decline-fill-in` | `rejected` | the requester declines the first form |
| `decline-order` | `rejected` | within the threshold, the order is declined |
| `ordered-above-threshold` | `ordered` | manager and finance approve |
| `ordered-within-threshold` | `ordered` | manager approves, no finance |
| `rejected-by-finance` | `rejected` | above the threshold, finance rejects |
| `rejected-by-manager` | `rejected` | the manager rejects |
| `same-question-twice` | `ordered` | sent back, edited, an unchanged answer, then approved and ordered |
| `send-back-without-question` | `rejected` | a send-back with no question is not taken, then the manager rejects |
| `sent-back-then-finance-declines` | `rejected` | sent back, edited, approved, finance rejects |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | The requester. The text leaves it open ("whoever orders records the order number"); the requester knows exactly what is needed, takes part in every request whatever the amount, and this adds no role the text does not name. | assume | expert |
| `states:decline-after:Order` | When whoever orders declines to place the order after every approval was given, how does the request end? | rejected: the same end as a refusal by the manager or finance. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it", and "anyone" covers whoever orders. The text does not itself describe a decline at the ordering step, so none has to be added; if one is possible, it ends as rejected, with no separate notOrdered end. | fact | expert |
| `gap:decline-after-approval:Order` | When whoever orders declines to place the order after every approval was given, how does the request end? | rejected: the same end as a refusal by the manager or finance. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it", and "anyone" covers whoever orders. The text does not itself describe a decline at the ordering step, so none has to be added; if one is possible, it ends as rejected, with no separate notOrdered end. | fact | expert |

`gap:decline-after-approval:Order` was merged with `states:decline-after:Order`. No question is left open.

### Assumptions

- The requester orders and records the order number (`cast:who-orders`). Reason: the source says only "whoever orders"; the requester knows what is needed, takes part in every request whatever the amount, and this adds no role the source does not name.

## Outside resources

None, so there are no fakes and no `fixtures/` folder.

## Ambiguities and decisions

- Who orders: the requester (assumption above).
- A decline at the ordering step: ends `rejected`, since the source allows only two ends.
- A declined form at any other person's step: also ends `rejected`, with status naming who declined.
- A send-back with no question: not accepted (`noQuestion`); the request stays with the manager.
- An edit that changes nothing, or leaves item or reason blank: not accepted (`unchanged`); the request stays with the requester.
- "above 1000 euros": strictly above goes to finance; 1000 itself does not. The threshold is the parameter `financeThresholdEur`.
- The send-back loop has no bound, as the source gives none.

## Coverage

`logs/coverage.json` lists no `untaken` pair: every `state:event` pair is taken by some path. It lists no agent states, no `real-*` path and nothing untraced.

Untested:

- Pair coverage does not show that every variant behind one event was tried. For example, a form answered "reject" and a declined form give the same `rejected` event in `ManagerReview` and `FinanceReview`.
- A `FillIn` answer with a blank item or reason has no event of its own in the charts, and the report's inputs do not show it being tried.
- The inputs do not show the boundary amount of exactly 1000 euros being tried.
- The paths are scripted runs; no run with real people or forms was made.

## Code

Style: code

| process | trigger leaves | table leaves | table rules | `${}` | `spawn` | `write` | trigger lines | handler lines |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 0 | 0 | 9 | 0 | 0 | 71 | 48 |

Code lines left: 119. There are no coded stand-ins (scripted 0, player 0, stand-in rows 0).

Residue (`logs/residue.json`), all of kind `rule`:

- `FillIn`: Trigger checks the fillIn form: a non-blank item and reason give filledIn and record item, reason and amountEur; a decline gives rejected and records status naming the requester.
- `ManagerReview`: Trigger checks the managerReview form: approve gives approved; sendBack with a non-blank question gives sendBack and records managerQuestion; reject or a decline gives rejected and records status naming the manager; sendBack with a blank or missing question gives noQuestion and assigns nothing.
- `EditRequest`: Trigger checks the editRequest form: a non-blank item and reason with at least one of item, reason or amountEur changed gives edited and records them; a decline gives rejected and records status naming the requester; an unchanged answer, or a blank item or reason, gives unchanged and assigns nothing.
- `CheckAmount`: Trigger compares amountEur with financeThresholdEur: above gives aboveThreshold, otherwise withinThreshold.
- `FinanceReview`: Trigger checks the financeReview form: approve gives approved; reject or a decline gives rejected and records status naming the finance team.
- `Order`: Trigger checks the order form: a non-blank order number gives ordered and records orderNumber; a decline gives rejected and records status naming the requester.

## Next step

None for agents: the process has no agent state and no `real-*` path.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/decline-edit.trace.json`
- `logs/check/decline-fill-in.trace.json`
- `logs/check/decline-order.trace.json`
- `logs/check/exit.txt`
- `logs/check/ordered-above-threshold.trace.json`
- `logs/check/ordered-within-threshold.trace.json`
- `logs/check/rejected-by-finance.trace.json`
- `logs/check/rejected-by-manager.trace.json`
- `logs/check/same-question-twice.trace.json`
- `logs/check/send-back-without-question.trace.json`
- `logs/check/sent-back-then-finance-declines.trace.json`
- `logs/check/summary.txt`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/residue.json`
- `logs/validate.txt`
- `paths/decline-edit.json`
- `paths/decline-fill-in.json`
- `paths/decline-order.json`
- `paths/ordered-above-threshold.json`
- `paths/ordered-within-threshold.json`
- `paths/rejected-by-finance.json`
- `paths/rejected-by-manager.json`
- `paths/same-question-twice.json`
- `paths/send-back-without-question.json`
- `paths/sent-back-then-finance-declines.json`
- `processes/PurchaseRequest/handlers/main/edit-request.ts`
- `processes/PurchaseRequest/handlers/main/fill-in.ts`
- `processes/PurchaseRequest/handlers/main/finance-review.ts`
- `processes/PurchaseRequest/handlers/main/manager-review.ts`
- `processes/PurchaseRequest/handlers/main/order.ts`
- `processes/PurchaseRequest/process.fsm.json`
- `processes/PurchaseRequest/process.json`
- `processes/PurchaseRequest/triggers/check-amount.ts`
- `processes/PurchaseRequest/triggers/edit-request.ts`
- `processes/PurchaseRequest/triggers/fill-in.ts`
- `processes/PurchaseRequest/triggers/finance-review.ts`
- `processes/PurchaseRequest/triggers/manager-review.ts`
- `processes/PurchaseRequest/triggers/order.ts`
