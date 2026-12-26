# MAPPING: purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`, one process, `PurchaseRequest`. "Owner n" is answer n of `questions-1.json`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (start) | who starts the run: the requester |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, asked again while the item or the reason is blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `FillIn` again (loop), then `ManagerReview` | a person's step, the form pre-filled, the question shown |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `PurchaseRequest/AmountCheck`, `FinanceReview` | a decision from data (`financeLimit`, default 1000), then a person's approval |
| "Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's approval, two answers only |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/Order` | a person's step |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "A request ends when it is ordered" | `ordered` end, from `Order`; `orderNumber` recorded, `status` `ordered` |
| "or when anyone rejects it" | `rejected` end, from `ManagerReview` (`rejectedByManager`) and `FinanceReview` (`rejectedByFinance`) |
| the requester gives the request up (declines the form, on any visit) | `rejected` end, `status` `withdrawn` (Owner 1) |
| the request cannot be ordered (the orderer declines the form) | `rejected` end, `status` `cancelled` (Owner 2) |
| the manager or the finance team declines the form | `rejected` end, as their rejection |
| a rejection's reason | asked again until given (Owner 4); kept in `rejectionReason`, an output of the run |
| "sends it back to the requester with a question" | `sentBack` from `ManagerReview` to `FillIn` (loop, no bound: Owner 3); a blank question is asked again |
| the amount is exactly 1000 euros or less | `withinLimit` from `AmountCheck` to `Order` |
| the amount is above 1000 euros | `aboveLimit` from `AmountCheck` to `FinanceReview` |
| the amount is changed in an edit after a question | the edited amount is the one `AmountCheck` reads |

## Outside resources

None: ordering happens outside the run; the orderer reports the order number in a form.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillIn` | `submitted`, `rejected` (`FillIn`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `rejected` (`ManagerReview`), `sentBack` |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (whoever the team assigns: Owner 5, assumed) | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `AmountCheck` | `aboveLimit`, `withinLimit` |

## Goals

- `PurchaseRequest`'s outcome "the request is ordered and orderNumber holds its order number" (`ordered`): `Order` records it, on a request `FillIn` made, `ManagerReview` approved and, when `AmountCheck` read it above the limit, `FinanceReview` approved.
- "it is rejected, status naming by whom and rejectionReason saying why" (`rejected`): `FillIn` (withdrawn), `ManagerReview`, `FinanceReview`, `Order` (cancelled).
