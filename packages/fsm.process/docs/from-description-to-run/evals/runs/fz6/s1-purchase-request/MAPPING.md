# MAPPING

One process, `PurchaseRequest` (root state `PurchaseRequest/PurchaseRequest`). The quotes are the source's words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work" | `PurchaseRequest/PurchaseRequest` | the whole run, started by the requester |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, re-asked until item, reason and an amount above 0 are given |
| "Their manager reviews the request." "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's decision; sending back needs a question |
| "the requester ... answers the question by editing the request" | `PurchaseRequest/AnswerQuestion` | a person's step; the edit must change the request |
| "When the amount is above 1000 euros, the finance team must also approve it" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "after the manager does" "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's decision, reached only after the manager's approval |
| "Once approved, the request is ordered" "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step (purchaser, assumed) |

## Sentences moved, done-when, otherwise, ends, loops

| row | route |
| --- | --- |
| "they do not send requests back" | `FinanceReview` has only `approved` and `rejected`, no `sendBack` |
| "after the manager does" | order of the states: `ManagerReview`, `CheckAmount`, then `FinanceReview` |
| done when the request is filled in | `FillIn` `submitted`: non-empty item and reason, amount above 0; anything else is asked again |
| done when the manager has decided | `ManagerReview` `approved`, `sendBack` (non-empty question) or `rejected` |
| done when the question is answered | `AnswerQuestion` `resubmitted`: differs from the version sent back and stays complete |
| done when the amount is routed | `CheckAmount` `aboveThreshold` (above 1000) or `withinThreshold` (1000 or less) |
| done when finance has decided | `FinanceReview` `approved` or `rejected` |
| done when ordered | `Order` `ordered`: non-empty order number |
| the requester declines to file | `FillIn` `rejected`, end `rejected` |
| the manager rejects or declines the form | `ManagerReview` `rejected`, end `rejected` |
| the requester declines to answer | `AnswerQuestion` `rejected`, end `rejected` |
| finance rejects or declines the form | `FinanceReview` `rejected`, end `rejected` |
| the purchaser declines to order | `Order` `rejected`, end `rejected` (answered question `states:decline-after:Order`) |
| end `ordered`: "A request ends when it is ordered" | only from `Order`, so every route in has the manager's approval, finance's approval when above 1000 euros, and an order number |
| end `rejected`: "or when anyone rejects it" | from `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview`, `Order`; no order number on any route in |
| loop "A request sent back goes to the requester again ... and then it goes back to the manager." | `ManagerReview` `sendBack` to `AnswerQuestion`, `resubmitted` back to `ManagerReview`; unbounded, since the source sets no limit (the requester can decline to leave it) |
| outside resources | none, so no fakes |
| conflicts | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `AnswerQuestion` | `submitted`, `resubmitted`, `rejected` (`FillIn`), `rejected` (`AnswerQuestion`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sendBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| purchaser | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "the request is ordered with its order number recorded as `orderNumber`" (`ordered`): `Order`.
- `PurchaseRequest`'s outcome "or it is rejected" (`rejected`): `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`, by their `rejected` events.
