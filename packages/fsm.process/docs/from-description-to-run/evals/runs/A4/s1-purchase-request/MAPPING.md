# MAPPING: purchase requests → `PurchaseRequest`

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)" | `FillRequest` | a person's form: `item`, `purpose`, `amount` |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question" | `ManagerReview` | a person's choice with text: `approved`, `rejected`, `sentBack` |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `FillRequest` (later visits) | the same form, showing `question`, pre-filled with the last answer |
| "When the amount is above 1000 euros" | `CheckAmount` | a decision from data: `amount` against `financeThreshold` |
| "the finance team must also approve it … Finance can approve or reject" | `FinanceReview` | a person's approval: `approved`, `rejected` |
| "Once approved, the request is ordered: whoever orders records the order number" | `PlaceOrder` | a person acting outside the run and recording the result: `ordered` |

## Sentences moved, left out or interpreted

| source | where, and why |
| --- | --- |
| "Anyone on the team can ask to buy something for work" | who may start the run: no state; the access policy of the host decides who is on the team. The form asks for "work" purchases |
| "and then it goes back to the manager" | the transition `FillRequest` `submitted` → `ManagerReview`, the same on every visit |
| "after the manager does" | the order: `CheckAmount` is reached only by `ManagerReview` `approved` |
| "they do not send requests back" | `FinanceReview` has no send-back event or choice |
| "above 1000 euros" | parameter `financeThreshold`, default 1000; exactly 1000 is not above |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `item`, a required field of the form `request` |
| "why" | `purpose`, a required field |
| "how much it costs (in euros)" | `amount`, a required number field, zero or more |
| "a question" | `question`, a field of the form `review`; the rule for `sentBack` requires it |
| "the order number" | `orderNumber`, a required field of the form `order` |

## Done when, otherwise, ends, loops

| row | rule or route |
| --- | --- |
| the request is filled in | `submitted`: `item` and `purpose` not blank; otherwise the form is asked again (`reask`) |
| sent back "with a question" | `sentBack`: the question is not blank; otherwise the form is asked again |
| not above the threshold (the source's implied "otherwise") | `withinThreshold` → `PlaceOrder` |
| "records the order number" | `ordered`: the number is not blank; otherwise the form is asked again |
| end "when it is ordered" | `ordered`: approved by the manager, and by finance when above the threshold, on both routes in; `orderNumber` recorded |
| end "when anyone rejects it" | `rejected`: from `ManagerReview`, `FinanceReview`; `status` names who |
| (engine) a form is declined | `rejected` too, from any form; `status` names the cause (assumed, `RESULT.md`) |
| loop: sent back and edited | `ManagerReview` `sentBack` → `FillRequest` `submitted` → `ManagerReview`; the source gives no bound, so none |

No outside resource: the order is placed by a person, who records its number in the form. No sentence of the source contradicts another.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillRequest` | `submitted`, `rejected` |
| manager | `ManagerReview` | `approved`, `sentBack`, `rejected` |
| finance (the finance team) | `FinanceReview` | `approved`, `rejected` |
| orderer (assumed: the source says "whoever orders") | `PlaceOrder` | `ordered`, `rejected` |
| (decision) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`: "ordered, with orderNumber its order's number" (`ordered`): `FillRequest` (the request), `ManagerReview` (the manager's approval), `CheckAmount` (whether finance must approve), `FinanceReview` (finance's approval, when the amount is above the threshold), `PlaceOrder` (`orderNumber`, `status`).
- `PurchaseRequest`: "rejected, with who ended it" (`rejected`): `ManagerReview`, `FinanceReview` (a rejection), `FillRequest` (given up), `PlaceOrder` (not ordered), each setting `status`.
- Actions the source assigns: fill in and edit the request (`FillRequest`, requester); review it (`ManagerReview`, manager); approve a large amount (`FinanceReview`, finance); order and record the number (`PlaceOrder`, orderer).
