# MAPPING

Source: `source.md` ("Purchase requests"). One process, `PurchaseRequest`; its root state is `PurchaseRequest/PurchaseRequest`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/PurchaseRequest`, `PurchaseRequest/FillIn` | the process as a whole; who may start it |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, re-asked while the item or reason is blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's decision, with a question when sent back |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step on the pre-filled request (loop) |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `PurchaseRequest/FinanceReview` | a person's decision |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/Order` | a person's step |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "The requester fills in ..." | `FillIn`: `submitted` to `ManagerReview` |
| the requester declines the first form | `FillIn`: `rejected` to the `rejected` end |
| a blank item or reason on the first form | `FillIn` asks again (loop `FillIn:reask`, unbounded: the requester may decline) |
| "The manager approves it" | `ManagerReview`: `approved` to `CheckAmount` |
| "rejects it" | `ManagerReview`: `rejected` (also a declined form) to the `rejected` end |
| "sends it back to the requester with a question" | `ManagerReview`: `sentBack` to `AnswerQuestion` |
| sent back with no question | `ManagerReview` asks again (loop `ManagerReview:reask`) |
| "then it goes back to the manager" | `AnswerQuestion`: `resubmitted` to `ManagerReview` (loop `ManagerReview` to `AnswerQuestion` and back, unbounded: the source sets no limit; the manager may reject and the requester may decline) |
| a blank item or reason on the edit | `AnswerQuestion` asks again (loop `AnswerQuestion:reask`) |
| the requester declines the edit form | `AnswerQuestion`: `rejected` to the `rejected` end |
| the amount is above the threshold | `CheckAmount`: `aboveThreshold` to `FinanceReview` |
| the amount is not above the threshold | `CheckAmount`: `withinThreshold` to `Order` |
| "Finance can approve or reject" | `FinanceReview`: `approved` to `Order`; `rejected` (also a declined form) to the `rejected` end |
| "they do not send requests back" | `FinanceReview` has no send-back event |
| a finance answer no event takes | `FinanceReview` would ask again (`FinanceReview:reask`); the form's schema allows no such answer |
| "records the order number" | `Order`: `ordered` to the `ordered` end |
| a blank order number | `Order` asks again (loop `Order:reask`) |
| the orderer declines | `Order`: `rejected` to the `rejected` end (answer `states:decline-after:Order`) |
| "A request ends when it is ordered" | end `ordered`: on every route in, the manager approved, the finance team too when the amount is above the threshold, and the order number is recorded |
| "or when anyone rejects it." | end `rejected`: on every route in, the requester, manager, finance team or orderer rejected or declined, and no order number is recorded |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `AnswerQuestion` | `submitted`, `resubmitted`, `rejected` (`FillIn`), `rejected` (`AnswerQuestion`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "ends ordered with its order number recorded" (`ordered`): `Order`, after `ManagerReview` and, above the threshold, `FinanceReview`; "else it ends rejected" (`rejected`): `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`.
