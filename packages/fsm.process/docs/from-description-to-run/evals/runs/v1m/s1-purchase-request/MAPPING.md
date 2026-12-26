# MAPPING

The source, as its rows quote it: "Anyone on the team can ask to buy something for work ... A request ends when it is ordered or when anyone rejects it."

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work" | `PurchaseRequest/PurchaseRequest` | the process; its starter is the requester |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step, re-asked while what or why is only spaces |
| "Their manager reviews the request." "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's decision; also writes `request.md` |
| "who answers the question by editing the request, and then it goes back to the manager" | `PurchaseRequest/EditRequest` | a person's step |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "the finance team must also approve it after the manager does" "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's decision |
| "Once approved, the request is ordered" "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step |

## Sentences the chart moves or leaves out

| source | where and why |
| --- | --- |
| "they do not send requests back" | `FinanceReview` has no `sentBack` event: only `approved` and `rejected` |

## Done when, otherwise, ends, loops, outside, conflicts

| row | route |
| --- | --- |
| done: the request is filled in | `FillIn`: `submitted` needs what and why that are not blank |
| done: the manager has decided | `ManagerReview`: `approved`, `sentBack` (needs a question) or `rejected` |
| done: the question is answered | `EditRequest`: `resubmitted`; no check that anything changed (assumed) |
| done: finance has decided | `FinanceReview`: `approved` or `rejected` |
| done: the order number is recorded | `Order`: `ordered` needs a number that is not blank |
| otherwise: blank what or why | `FillIn` or `EditRequest` asks again |
| otherwise: sent back without a question | `ManagerReview` asks again |
| otherwise: blank order number | `Order` asks again |
| the amount is above the threshold | `CheckAmount` `aboveThreshold` to `FinanceReview`; path `happy` `route` |
| the amount is at or below the threshold | `CheckAmount` `withinThreshold` to `Order`; path `order-declined` `route` |
| the requester declines a form | `rejected` end (`FillIn`, `EditRequest`) |
| the manager or finance rejects or declines | `rejected` end |
| the orderer declines an approved request | `rejected` end; path `order-declined` `route` |
| end `ordered`: approved on every route in, order number recorded | entered only by `Order` `ordered`, after `ManagerReview` `approved` and, above the threshold, `FinanceReview` `approved` |
| end `rejected`: someone rejected or declined, no order number | entered only by the `rejected` events |
| loop: sent back, edited, reviewed again (unbounded: the source sets no limit) | `ManagerReview` `sentBack` to `EditRequest`, `resubmitted` to `ManagerReview`; path `same-question` `route` |
| outside resources | none, so no fake |
| conflicts | none |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `EditRequest` | `submitted`, `resubmitted`, `rejected` (`FillIn`), `rejected` (`EditRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s fact "the request is ordered with its order number recorded": `Order`, end `ordered`.
- `PurchaseRequest`'s fact "or it is rejected": `FillIn`, `ManagerReview`, `EditRequest`, `FinanceReview` or `Order`, end `rejected`.
