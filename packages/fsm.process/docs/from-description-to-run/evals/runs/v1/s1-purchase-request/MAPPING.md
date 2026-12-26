# MAPPING

The process is `PurchaseRequest/PurchaseRequest`: one chart, every step a state of it.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team" "ask to buy something for work" | `PurchaseRequest/FillIn` | a person's step: the requester starts the run |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step; `submitted` needs a non-blank item and reason |
| "Their manager reviews the request." | `PurchaseRequest/ManagerReview` | a person's step |
| "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's choice with text: `approved`, `rejected`, `sentBack` (needs a question) |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step, prefilled with the request; `resubmitted` returns to `ManagerReview` (loop) |
| "When the amount is above 1000 euros, the finance team must also approve it" | `PurchaseRequest/CheckAmount` | a decision from data: `aboveLimit` / `withinLimit` against `financeThresholdEur` (default 1000) |
| "after the manager does" | `PurchaseRequest/CheckAmount` | (engine) the order of steps: `CheckAmount` is reached only by the manager's `approved` |
| "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's approval: `approved`, `rejected` |
| "they do not send requests back" | `PurchaseRequest/FinanceReview` | a restriction: the state has no `sentBack` |
| "Once approved, the request is ordered" | `PurchaseRequest/Order` | a person's step, reached only after the approvals |
| "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step: `ordered` needs a non-blank order number |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "A request ends when it is ordered" | `ordered` end: every route in passes the manager's `approved`, the finance team's `approved` when the amount is above the threshold, and a recorded order number |
| "or when anyone rejects it" | `rejected` end: the requester, manager, finance team or orderer rejects or declines |
| a blank item or reason | `FillIn` and `AnswerQuestion` ask again |
| the requester declines the form | `FillIn` `rejected` or `AnswerQuestion` `rejected`: `rejected` end |
| the manager rejects or declines | `ManagerReview` `rejected`: `rejected` end |
| the manager sends back without a question | `ManagerReview` asks again |
| the manager sends back with a question | `sentBack` to `AnswerQuestion`, then `resubmitted` to `ManagerReview` (loop, unbounded: the manager or the requester can end it by rejecting or declining) |
| "answers the question by editing the request" | `AnswerQuestion`: the form is prefilled for editing; the table does not check that anything changed (see RESULT.md) |
| finance rejects or declines | `FinanceReview` `rejected`: `rejected` end |
| the orderer declines an approved request | `Order` `rejected`: `rejected` end |
| a blank order number | `Order` asks again |

No "done when" sentence beyond the two ends, no outside resource to fake, and no conflict between sentences.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `AnswerQuestion` | `submitted`, `resubmitted`, `rejected` (`FillIn`), `rejected` (`AnswerQuestion`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `CheckAmount` | `aboveLimit`, `withinLimit` |

## Goals

- `PurchaseRequest`'s outcome "The request is ordered with its order number recorded" (`ordered`): `Order` records the number, after `ManagerReview` and, above the threshold, `FinanceReview`.
- "or it is rejected" (`rejected`): `FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview` or `Order`, by their `rejected` events.
