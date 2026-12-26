# MAPPING

Process `PurchaseRequest`. Its root state is `PurchaseRequest`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/FillIn` | a person's step (starts the run) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, asked again while the item or the reason is blank |
| "Their manager reviews the request." | `PurchaseRequest/ManagerReview` | a person's step |
| "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's decision, with the question as text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step, a loop back to `ManagerReview` |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "Finance can approve or reject; they do not send requests back." | `PurchaseRequest/FinanceReview` | a person's decision, approve or reject only |
| "Once approved, the request is ordered and whoever orders records the order number." | `PurchaseRequest/Order` | a person's step |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| done when the request states what, why and the cost | checked by `FillIn` on `filledIn` (item and reason not blank) |
| otherwise: a blank item or reason | `FillIn` asks again |
| otherwise: the requester declines the form | `FillIn` `rejected` to the `rejected` end |
| done when the manager has decided | `ManagerReview`: `approved`, `sentBack` (only with a question) or `rejected` |
| otherwise: sent back with no question | `ManagerReview` asks again |
| otherwise: the manager rejects or declines | `ManagerReview` `rejected` to the `rejected` end |
| done when the sent-back request is edited | `AnswerQuestion` `edited`: it differs from the one sent back and no field is blank |
| otherwise: unchanged or blank | `AnswerQuestion` asks again |
| otherwise: the requester declines to answer | `AnswerQuestion` `rejected` to the `rejected` end |
| done when the amount is compared | `CheckAmount`: `aboveThreshold` to `FinanceReview`, `withinThreshold` (1000 or less) to `Order` |
| done when finance has decided | `FinanceReview`: `approved` to `Order` |
| otherwise: finance rejects or declines | `FinanceReview` `rejected` to the `rejected` end |
| done when the order number is recorded | `Order` `ordered`: the number is not blank |
| otherwise: a blank order number | `Order` asks again |
| otherwise: the orderer declines to order | `Order` `rejected` to the `rejected` end |
| end: "A request ends when it is ordered" | `ordered`: on every route in, the manager approved, finance approved when the cost is above 1000 euros, and the order number is recorded |
| end: "or when anyone rejects it." | `rejected`: the requester, manager, finance team or orderer rejected or declined, and no order number is recorded |
| loop: sent back and edited | `ManagerReview` `sentBack` to `AnswerQuestion`, `edited` back to `ManagerReview`; unbounded, the source names no limit, and either person can end it by rejecting |
| loops: a form asked again | `FillIn`, `ManagerReview`, `AnswerQuestion`, `Order`; unbounded, the person may decline |
| outside resources | none, so no fake |
| conflicts | none found in the source |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `AnswerQuestion` | `filledIn`, `rejected` (`FillIn`), `edited`, `rejected` (`AnswerQuestion`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "ordered with its order number recorded" (`ordered`): `Order`, after `ManagerReview` and, above the threshold, `FinanceReview`.
- `PurchaseRequest`'s outcome "or rejected" (`rejected`): `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`.
