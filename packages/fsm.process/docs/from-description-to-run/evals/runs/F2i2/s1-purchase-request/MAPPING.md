# MAPPING

Source: `evals/scenarios/s1-purchase-request/source.md`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (the run) | the requester starts the run; no check of who asks |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `FillIn` | a person's step: `item`, `purpose`, `amount` |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `FillIn` again, then `ManagerReview` | a loop: the form shows the question, pre-filled with the request |
| "When the amount is above 1000 euros" | `AmountCheck` | a decision from data (`financeThreshold`, default 1000; exactly 1000 is not above) |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's choice, no send-back |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step: `orderNumber` |
| "A request ends when it is ordered or when anyone rejects it." | the ends `ordered`, `rejected` | ends |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the manager sends back with a question | `sendBack` to `FillIn`, `question` shown there (loop, unbounded: the source gives no limit) |
| the manager sends back with no question (engine) | asked again, serving "with a question" |
| an answer of spaces only in the request or the order number (engine) | asked again, serving "fills in", "records the order number" |
| the requester declines the form | `rejected` end, `status` `withdrawn` (the source names no other non-success end) |
| the manager rejects, or declines the form | `rejected` end, `status` `rejectedByManager` |
| finance rejects, or declines the form | `rejected` end, `status` `rejectedByFinance` |
| the orderer declines the form | `rejected` end, `status` `cancelled` |
| success | `ordered` end, `status` `ordered`, `orderNumber` recorded |

## Outside resources

None: the order is placed outside the run by the orderer, who records its number.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillIn` | `submitted`, `rejected` |
| manager | `ManagerReview` | `approved`, `sendBack`, `rejected` |
| finance | `FinanceReview` | `approved`, `rejected` |
| orderer (assumed) | `Order` | `ordered`, `rejected` |
| (decision) | `AmountCheck` | `large`, `small` |

## Goals

- `PurchaseRequest`'s outcome "the request is ordered, with its order number in orderNumber" (`ordered`): `FillIn` (what is ordered), `ManagerReview` (the manager's approval), `AmountCheck` (whether finance must approve), `FinanceReview` (finance's approval, when the amount is above the threshold), `Order` (the order number and `status`, by the orderer).
- `PurchaseRequest`'s outcome "or it is rejected; status names which, and why" (`rejected`): `ManagerReview`, `FinanceReview`, `FillIn` (the requester gave up) and `Order` (not ordered) each set `status`.

