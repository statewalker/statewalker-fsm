# Source to chart mapping

The library has one process, `PurchaseRequest`.

## Stages, decisions, people, waits, parallel groups

| Source | State | Kind |
|---|---|---|
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/SubmitRequest` | person (requester) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/SubmitRequest` | stage, person and wait (form `request`) |
| "Their manager reviews the request." | `PurchaseRequest/ManagerReview` | stage, person and wait (form `review`) |
| "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | decision (`approved`, `rejected`, `sentBack`) |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `PurchaseRequest/EditRequest` | stage, person and wait (form `edit`) |
| "and then it goes back to the manager." | `PurchaseRequest/EditRequest` (`resubmitted` to `ManagerReview`) | loop |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `PurchaseRequest/CheckAmount` | decision (`amount > financeThreshold`, default 1000) |
| "the finance team must also approve it after the manager does." | `PurchaseRequest/FinanceReview` | stage, person and wait (approval `finance`) |
| "Finance can approve or reject; they do not send requests back." | `PurchaseRequest/FinanceReview` | decision (`approved`, `rejected`) |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/RecordOrder` | stage, person and wait (form `order`) |

The source has no parallel group, and the chart has none.

## Ends

| Source | Transition | What holds there |
|---|---|---|
| "A request ends when it is ordered" | `PurchaseRequest/RecordOrder` `ordered` to end | The manager approved, finance approved too if the amount is above `financeThreshold`, and `orderNumber` is recorded. |
| "or when anyone rejects it." | `rejected` to end from `ManagerReview`, `FinanceReview` | `rejectedBy` is `manager` or `finance`; `rejectionReason` holds the comment, or is empty; no order number. |
| Not in the source (see RESULT.md, Ambiguities) | `rejected` to end from `SubmitRequest`, `EditRequest`, `RecordOrder`, and from a declined or expired form in `ManagerReview`, `FinanceReview` | `rejectedBy` names the role whose form was declined or expired; `rejectionReason` holds a fixed sentence; no order number. |

## Loops

| Source | Loop | Note |
|---|---|---|
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `ManagerReview` `sentBack` to `EditRequest` `resubmitted` to `ManagerReview` | No limit on the number of rounds. |
| Not in the source | Ask again in `SubmitRequest`, `EditRequest`, `ManagerReview`, `RecordOrder` | An answer that is only spaces, or a send-back without a question, is refused and asked again. |

## Sentences left out

None. The heading "Purchase requests" is a title, not a step. Two phrases are not enforced by any check: "on the team" (who holds the `requester` role is not decided by the chart) and "for work" (left to the approvers' judgement).

## Cast

| Role | States |
|---|---|
| requester | `SubmitRequest`, `EditRequest` |
| manager | `ManagerReview` |
| finance | `FinanceReview` |
| purchaser | `RecordOrder` |

`CheckAmount` asks no one.

## Goals

- The request says what to buy, why and the cost in euros: produced by `SubmitRequest` (revised by `EditRequest`); holds at `ordered`, and at every `rejected` end reached after submission.
- The manager approved the request: `ManagerReview`; holds at `ordered`.
- Finance approved a request above the threshold: `CheckAmount` then `FinanceReview`; holds at `ordered`.
- The order number is recorded: `RecordOrder` (`orderNumber`); holds at `ordered`.
- A rejection by the manager or by finance is recorded: `ManagerReview` or `FinanceReview` (`rejectedBy`, `rejectionReason`); holds at `rejected`.
