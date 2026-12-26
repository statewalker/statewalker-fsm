# MAPPING: purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`, flat (five states; no phase shares cells of its own).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` | the start: the requester starts the run; no input is needed before the first form |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step: form `request` (`item`, `purpose`, `amount`), sends `submitted` |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a person's decision: form `managerReview`, sends `approved`, `rejected`, `sentBack` |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Request` (again) | the same form, showing `question`, pre-filled with the last answer; `submitted` leads to `ManagerReview` again |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `AmountCheck`, then `FinanceReview` | (engine) a decision from data (`amount` against the parameter `financeThreshold`, default 1000): `aboveThreshold`, `withinThreshold`; then a person's approval |
| "Finance can approve or reject; they do not send requests back." | `FinanceReview` | form `financeReview`: `approved`, `rejected`, and no third choice |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step outside the system, its result recorded: form `order` (`orderNumber`), sends `ordered` |
| "A request ends when it is ordered or when anyone rejects it." | the ends `ordered`, `rejected` | ends |

## Required contents

| item | carried by |
| --- | --- |
| what they want to buy | `Request`, required field `item`, then the variable `item` |
| why | `Request`, required field `purpose`, then the variable `purpose` |
| how much it costs (in euros) | `Request`, required field `amount` (a number, cents allowed), then the variable `amount` |
| the manager's question | `ManagerReview`, field `question`, then the variable `question`, shown in `Request`'s form |
| the order number | `Order`, required field `orderNumber`, then the variable `orderNumber` |

## Done when

| kind of item | rule that checks it |
| --- | --- |
| a filled-in request | `Request` `submitted`: `item` and `purpose` not blank; the schema requires `amount` |
| a send-back "with a question" | `ManagerReview` `sentBack`: `question` not blank |
| an ordered request | `Order` `ordered`: `orderNumber` not blank |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| amount not above the threshold ("When the amount is above 1000 euros") | `withinThreshold`: straight to `Order` |
| the manager rejects | end `rejected`, `status` "rejected by the manager" |
| finance rejects | end `rejected`, `status` "rejected by finance" |
| an approver declines the form (engine: every form can be declined) | the same `rejected` and `status` as a reject |
| the requester declines the form (engine) | end `rejected`, `status` "withdrawn by the requester" (assumed) |
| the orderer declines the form (engine) | end `rejected`, `status` "not ordered" (assumed) |
| a blank text, or a send-back without its question (engine) | `reask`: the same form again, with what is missing |
| loop: sent back | `ManagerReview` `sentBack` to `Request`, `submitted` to `ManagerReview`; unbounded, the source gives no limit |
| end `ordered` | requires every approval due on its route, and `orderNumber` |
| end `rejected` | requires one participant's refusal, named in `status` |

No two sentences decide one case differently. Outside resources: none (the order is placed by a person, who records its number).

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `Request` | `submitted`, `rejected` (`Request`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `rejected` (`ManagerReview`), `sentBack` |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed: "whoever orders") | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `AmountCheck` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "the request is ordered, `orderNumber` holding its order number" (`ordered`): `Request` (what, why, cost), `ManagerReview` (the manager's approval), `AmountCheck` (whether finance is due), `FinanceReview` (finance's approval, when the amount is above the threshold), `Order` (the order number).
- "or it is refused, `status` saying by whom" (`rejected`): `Request`, `ManagerReview`, `FinanceReview` or `Order`, whichever refused.
- "sends it back to the requester with a question": `ManagerReview`, the manager; "answers the question by editing the request": `Request`, the requester.
- "records the order number": `Order`, the orderer.
