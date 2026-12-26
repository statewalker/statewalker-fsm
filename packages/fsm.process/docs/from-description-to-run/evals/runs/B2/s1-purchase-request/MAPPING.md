# MAPPING: purchase requests

Source: `source.md`. One process, `PurchaseRequest`; no child, no agent, no outside system driven by the run.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)" | `PurchaseRequest/Request` | a person's step, re-asked until nothing is blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question" | `PurchaseRequest/ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `PurchaseRequest/Request`, a later visit | the same form, filled in with the request, showing the question |
| "and then it goes back to the manager" | `Request` `submitted` to `ManagerReview` | a transition: the same one as for a new request |
| "When the amount is above 1000 euros" | `PurchaseRequest/AmountCheck` | a decision from data, on `amount` and the parameter `financeThreshold` |
| "the finance team must also approve it after the manager does. Finance can approve or reject" | `PurchaseRequest/FinanceReview` | a person's approval |
| "they do not send requests back" | `FinanceReview` | no transition from it to `Request` or `ManagerReview` |
| "Once approved, the request is ordered: whoever orders records the order number" | `PurchaseRequest/Order` | a person's step: they order outside the run, and record the number |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "Anyone on the team can ask to buy something for work." | who may start a run: the host's access rule, out of the chart; the run's starter is the `requester` |
| "Their manager" | the role `manager`; which person that is, for this requester, the host resolves: a table cannot bind a person (RESULT.md, Departures) |
| "A request ends when it is ordered or when anyone rejects it." | the two ends, `ordered` and `rejected` |

## Required contents of the request

| item | carried by |
| --- | --- |
| "what they want to buy" | `Request` form field `item`, required, to variable `item`: shown by `ManagerReview`, `FinanceReview`, `Order` |
| "why" | field `why`, required, to variable `why`: shown by the same three |
| "how much it costs (in euros)" | field `amount`, a number of euros (cents allowed), to variable `amount`: shown by the same three, read by `AmountCheck` |
| "a question" | `ManagerReview` field `question`, needed to send back, to variable `question`: shown by `Request` |
| "the order number" | `Order` field `orderNumber`, required, to variable `orderNumber` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the manager sends the request back | `sentBack` to `Request`, then `submitted` to `ManagerReview` (loop, unbounded: the source gives no limit; the requester may withdraw, the manager may reject) |
| the amount changes while the request is edited | `AmountCheck` comes after every manager's approval, so it reads the last amount |
| the amount is exactly the threshold | `withinThreshold` to `Order`: the source says "above" |
| the amount is above the threshold | `aboveThreshold` to `FinanceReview` |
| the manager rejects, or declines the form | `rejected` end, `status` `rejectedByManager` |
| finance rejects, or declines the form | `rejected` end, `status` `rejectedByFinance` |
| (engine) the requester declines the form, first or sent back | `rejected` end, `status` `withdrawn`: the source's only end without an order |
| (engine) the orderer declines the form | `rejected` end, `status` `orderCancelled`: "when anyone rejects it" |
| (engine) a blank item, reason, question or order number | `reask`: the same form again, with what is missing (loop, unbounded: the form can be declined) |
| success | `ordered` end, after the manager's approval and, above the threshold, finance's |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `Request` | `submitted`, `rejected` (`Request`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed: "whoever orders") | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `AmountCheck` | `aboveThreshold`, `withinThreshold` |

## Goals

- "The request is ordered and orderNumber holds its order number" (`ordered`): `Order`, reached only through `ManagerReview` `approved` and, when the amount is above `financeThreshold`, `FinanceReview` `approved`.
- "it is not to be ordered and status says who stopped it" (`rejected`): `Request` (withdrawn), `ManagerReview` (rejectedByManager), `FinanceReview` (rejectedByFinance), `Order` (orderCancelled).
- Actions the source assigns: the requester fills in and edits the request (`Request`); the manager reviews it (`ManagerReview`); finance also approves a large one (`FinanceReview`); whoever orders orders it and records the number (`Order`).
