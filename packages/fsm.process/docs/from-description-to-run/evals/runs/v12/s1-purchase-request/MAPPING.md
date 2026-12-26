# MAPPING

The process is `PurchaseRequest`. The `source` column quotes the source's words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work" | `PurchaseRequest/FillRequest` | a person's step (the start) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillRequest` | a person's step, asked again while what or why is blank |
| "Their manager reviews the request." | `PurchaseRequest/ManagerReview` | a person's step; writes `request.md` |
| "The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's decision (`approved`, `rejected`, `sentBack`) |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step (loop back to `ManagerReview` on `resubmitted`) |
| "When the amount is above 1000 euros, the finance team must also approve it" | `PurchaseRequest/AmountCheck` | a decision from data (`financeThresholdEur`, default 1000) |
| "after the manager does" | `PurchaseRequest/FinanceApproval` | order of stages: a composite of `AmountCheck` and `FinanceReview`, entered only on the manager's `approved` |
| "Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's decision |
| "Once approved, the request is ordered" | `PurchaseRequest/Order` | a person's step |
| "whoever orders records the order number" | `PurchaseRequest/Order` | a person's step; the number is required |
| (engine) "A request ends when it is ordered or when anyone rejects it." | `PurchaseRequest/PurchaseRequest` | the root, holding every stage and both ends |

## Sentences moved or left out

| sentence | where and why |
| --- | --- |
| "they do not send requests back" | `PurchaseRequest/FinanceReview` has no `sentBack` event: its events are `approved` and `rejected` only |
| "after the manager does" | the route `ManagerReview` `approved` to `AmountCheck`; finance is not reachable otherwise |

No sentence is out of scope.

## Done when

| done when | checking state |
| --- | --- |
| the request states what, why and the cost in euros | `FillRequest` `submitted`; `AnswerQuestion` `resubmitted` (what and why must not be blank) |
| the manager's verdict is given; a send-back carries a question | `ManagerReview` |
| the amount is compared with the threshold | `AmountCheck` |
| the finance team's verdict is approve or reject | `FinanceReview` |
| the order number is recorded | `Order` `ordered` (the number must not be blank) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| amount above 1000 euros | `AmountCheck` `aboveThreshold` to `FinanceReview` |
| otherwise (1000 euros or less) | `AmountCheck` `withinThreshold` to `Order` |
| what or why left blank | the form is not accepted by the table, in `FillRequest` and `AnswerQuestion` |
| send-back without a question | not accepted by the table in `ManagerReview` |
| the requester declines a form | `FillRequest` or `AnswerQuestion` `rejected` to the `rejected` end, `rejectedBy` = requester |
| the manager rejects or declines | `ManagerReview` `rejected` to `rejected`, `rejectedBy` = manager |
| finance rejects or declines | `FinanceReview` `rejected` to `rejected`, `rejectedBy` = finance team |
| the orderer declines | `Order` `rejected` to `rejected`, `rejectedBy` = orderer |
| end `ordered` | the source requires on every route in: the manager approved; above 1000 euros, finance approved too; the order number is recorded. The only route in is `Order` `ordered` |
| end `rejected` | the source requires a rejection by someone; every route in is a `rejected` event, which records who in `rejectedBy` |
| loop `ManagerReview` `sentBack`, `AnswerQuestion` `resubmitted` | unbounded: the source gives no bound; the manager may approve or reject, and the requester may decline |

## Outside resources

None: the source names no outside system, so there is no fake.

## Conflicts

None found in the source.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillRequest`, `AnswerQuestion` | `submitted`, `resubmitted`, `rejected` (`FillRequest`), `rejected` (`AnswerQuestion`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `rejected` (`ManagerReview`), `sentBack` |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer | `Order` | `ordered`, `rejected` (`Order`) |
| (check, decision, clock) | `AmountCheck` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "ordered with its order number recorded" (`ordered`): `Order`.
- `PurchaseRequest`'s outcome "rejected with the refusing role recorded" (`rejected`): `FillRequest`, `AnswerQuestion`, `ManagerReview`, `FinanceReview`, `Order`.
- `FinanceApproval`'s outcome "within `financeThresholdEur`": `AmountCheck`.
- `FinanceApproval`'s outcome "approved by the finance team, or refused by the finance team": `FinanceReview`.
