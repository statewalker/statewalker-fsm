# Mapping: purchase requests

## Stages, decisions, people and waits

| Source words | State | Kind |
|---|---|---|
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/PurchaseRequest` (root process) | process; who may start it is the `requester` role |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillRequest`: `filled`, `rejected` | stage; person (requester); wait on a form |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview`: `approved`, `rejected`, `sentBack` | decision; person (manager); wait on a form |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `PurchaseRequest/EditRequest`: `edited`, `rejected` | stage; person (requester); wait on a form |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `PurchaseRequest/RouteByAmount`: `financeNeeded`, `financeSkipped` | decision on data (`amount > 1000`), no person |
| "Finance can approve or reject; they do not send requests back." | `PurchaseRequest/FinanceReview`: `approved`, `rejected` | decision; person (finance team); wait on an approval |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/RecordOrder`: `ordered`, `rejected` | stage; person (purchaser); wait on a form |

The source has no parallel group.

## Ends

| Source words | State and event | What holds there |
|---|---|---|
| "A request ends when it is ordered" | `PurchaseRequest/RecordOrder` `ordered` | end `ordered`: the manager approved, the finance team approved too when the amount is above 1000 euros, and `orderNumber` holds the recorded number |
| "or when anyone rejects it." | `rejected` from `PurchaseRequest/FillRequest`, `PurchaseRequest/ManagerReview`, `PurchaseRequest/EditRequest`, `PurchaseRequest/FinanceReview`, `PurchaseRequest/RecordOrder` | end `rejected`: someone asked to act refused or declined; no order number is recorded |

## Loops

| Source words | States | Repeats while |
|---|---|---|
| "and then it goes back to the manager." | `PurchaseRequest/EditRequest` `edited` → `PurchaseRequest/ManagerReview` `sentBack` → `PurchaseRequest/EditRequest` | the manager sends the request back; the chart sets no bound |

## Sentences left out

| Source words | Why |
|---|---|
| "# Purchase requests" | a heading; it states no step or rule |

## Cast

| Role | States |
|---|---|
| requester | `PurchaseRequest/FillRequest`, `PurchaseRequest/EditRequest` |
| manager | `PurchaseRequest/ManagerReview` |
| finance team | `PurchaseRequest/FinanceReview` |
| purchaser | `PurchaseRequest/RecordOrder` |

## Goals

- The request is ordered: `PurchaseRequest/RecordOrder` (`ordered`); holds at end `ordered`.
- Its order number is recorded in `orderNumber`: `PurchaseRequest/RecordOrder` (`ordered`); holds at end `ordered`.
- The request is rejected: `PurchaseRequest/FillRequest`, `PurchaseRequest/ManagerReview`, `PurchaseRequest/EditRequest`, `PurchaseRequest/FinanceReview` or `PurchaseRequest/RecordOrder` (`rejected`); holds at end `rejected`.
