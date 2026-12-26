# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/FillIn` | a person's step: the requester starts the run |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, re-asked until item and reason are given and the cost is above zero |
| "Their manager reviews the request." "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's step: a choice of three, with a question when sent back |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step, the form filled with the current request; loops to the manager |
| (engine) groups the amount check with finance's review: "the finance team must also approve it after the manager does" | `PurchaseRequest/FinanceApproval` | composite of `CheckAmount` and `FinanceReview` |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "the finance team must also approve it after the manager does" "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's step: approve or reject |
| "Once approved, the request is ordered" "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step: order and record the number |
| "A request ends when it is ordered or when anyone rejects it." | `PurchaseRequest/PurchaseRequest` | the root: ends `ordered` or `rejected` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "they do not send requests back" | `FinanceReview` has `approved` and `rejected` only: no send-back route |
| an unusable request form (blank item or reason, cost not above zero) | `FillIn` or `AnswerQuestion` asks again (unbounded: the requester may decline) |
| a send-back without a question | `ManagerReview` asks again (unbounded: the manager may reject) |
| an order form without an order number | `Order` asks again (unbounded: the purchaser may decline) |
| the requester declines a form | `FillIn` `rejected` or `AnswerQuestion` `rejected`, to the end `rejected` |
| the manager rejects or declines | `ManagerReview` `rejected`, to the end `rejected` |
| the amount is above 1000 euros | `CheckAmount` `aboveThreshold` to `FinanceReview` |
| the amount is 1000 euros or less | `CheckAmount` `withinThreshold` to `Order` |
| finance rejects or declines | `FinanceReview` `rejected`, to the end `rejected` |
| the purchaser declines to order | `Order` `rejected`, to the end `rejected`, though the request was approved (question `states:decline-after:Order`) |
| end `ordered` | requires on its only route in (`Order` `ordered`): the manager approved, finance approved when above the threshold, and the order number is recorded |
| end `rejected` | requires on every route in: someone rejected or declined the request, and no order number is recorded |
| loop `ManagerReview` `sentBack` to `AnswerQuestion`, `answered` back to `ManagerReview` | unbounded: the source sets no limit; the manager may reject and the requester may decline |
| a request with no manager | out of scope: the source does not cover it; everyone is assumed to have a manager (`cast:managers-own-request`) |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `AnswerQuestion` | `filledIn`, `answered`, `rejected` (`FillIn`), `rejected` (`AnswerQuestion`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| purchaser | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "ordered with its order number recorded" (`ordered`): `Order` records the number.
- `PurchaseRequest`'s outcome "rejected with no order number" (`rejected`): `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`, by a rejection or a declined form.
- `FinanceApproval`'s outcome "a request above financeThresholdEur carries finance's decision": `CheckAmount` compares the amount, `FinanceReview` records the decision.
