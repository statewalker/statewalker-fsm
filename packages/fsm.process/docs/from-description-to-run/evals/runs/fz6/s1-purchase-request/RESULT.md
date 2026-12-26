# RESULT: PurchaseRequest

The written process is modelled as one checked FSM process, `PurchaseRequest`. Every path passed (`verified` = true).

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       decline-fill-in (rejected)
PASS       finance-rejects (rejected)
PASS       manager-rejects (rejected)
PASS       ordered-after-question (ordered)
PASS       ordered-within (ordered)
PASS       same-question (ordered)
```

## Paths

| path | end |
| --- | --- |
| `decline-fill-in` | `rejected` |
| `finance-rejects` | `rejected` |
| `manager-rejects` | `rejected` |
| `ordered-after-question` | `ordered` |
| `ordered-within` | `ordered` |
| `same-question` | `ordered` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? The source only says "whoever orders". | A separate purchaser role. The text deliberately names no one ("whoever orders records the order number"), so I would accept this choice: it keeps ordering distinct from requesting and approving, and one person can still hold several roles. The purchaser only places the order and records the order number; this is not another approval step. | assume | expert |
| `states:decline-after:Order` | How does a request end when it has every approval it needs, but whoever orders declines to order it? | It ends as rejected, like a refusal by the manager or finance. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" covers whoever orders, so no separate notOrdered end is needed. | fact | expert |
| `gap:decline-after-approval:Order` | How does a request end when it has every approval it needs, but whoever orders declines to order it? | It ends as rejected, like a refusal by the manager or finance. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" covers whoever orders, so no separate notOrdered end is needed. (Merged with `states:decline-after:Order`.) | fact | expert |

No question is left open.

## Assumptions

- A separate purchaser role orders and records the order number (`cast:who-orders`). Reason: the source names no one; this keeps ordering distinct from requesting and approving, and one person can still hold several roles.

## Ambiguities and decisions

These are modelling decisions. Apart from the two questions above, no one was asked about them.

- Declining a form at any person's step ends the request as `rejected`, since the source has only the two ends. At the manager and finance, declining and rejecting are the same `rejected` event.
- A resubmitted request must differ from the version sent back, because the requester "answers the question by editing the request".
- The manager can send a request back only with a non-empty question.
- "Above 1000 euros" is strict: exactly 1000 goes straight to ordering. The threshold is the parameter `financeThresholdEur`.
- The send-back loop has no bound, since the source sets none.

## Outside resources

None, so there are no fakes and no `fixtures/` folder.

## Coverage

Pairs no path takes (`logs/coverage.json`, `untaken`). Both are gaps a further path could fill, as they need only a person's answer:

- `PurchaseRequest/AnswerQuestion:rejected`: the requester declines to answer the question.
- `PurchaseRequest/Order:rejected`: the purchaser declines to order.

Also not shown by the coverage file:

- `ManagerReview:rejected` and `FinanceReview:rejected` each cover both a reject verdict and a declined form. Coverage counts the event only, so it does not show that both were tried.
- It does not show which amounts the paths used, so the boundary at exactly 1000 euros is not confirmed as tested.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | triggers | handlers | scripted | player | trigger leaves | stand-in rows |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Lines of code left: 0. There is no residue.

## Next step

None for agents: the process has no agent states and no `real-*` path.

## Files

- `MAPPING.md`
- `RESULT.md`
- `processes/PurchaseRequest/process.json`
- `processes/PurchaseRequest/process.fsm.json`
- `paths/decline-fill-in.json`
- `paths/finance-rejects.json`
- `paths/manager-rejects.json`
- `paths/ordered-after-question.json`
- `paths/ordered-within.json`
- `paths/same-question.json`
- `logs/chart-texts.json`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/residue.json`
- `logs/validate.txt`
- `logs/check/summary.txt`
- `logs/check/exit.txt`
- `logs/check/decline-fill-in.trace.json`
- `logs/check/finance-rejects.trace.json`
- `logs/check/manager-rejects.trace.json`
- `logs/check/ordered-after-question.trace.json`
- `logs/check/ordered-within.trace.json`
- `logs/check/same-question.trace.json`
