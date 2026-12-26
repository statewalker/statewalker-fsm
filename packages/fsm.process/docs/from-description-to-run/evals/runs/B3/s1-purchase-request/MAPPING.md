# MAPPING: purchase requests

Source: `source.md` of the scenario. One process, `PurchaseRequest`, with a flat root: its states share the record of one request, so no phase has cells of its own.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)" | `FillRequest` | a person's step, asked again until neither text is blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question" | `ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager" | `FillRequest`, visited again: the form shows the question and holds the request as it was | a person's step (loop) |
| "When the amount is above 1000 euros" | `AmountCheck` | a decision from data |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back" | `FinanceReview` | a person's approval: two answers only |
| "Once approved, the request is ordered: whoever orders records the order number" | `Order` | a person's step: they order outside the process and record the number |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `item`: a required field of `FillRequest`, shown to the manager, finance and the orderer |
| "why" | `reason`: the same |
| "how much it costs (in euros)" | `amount`: the same, a number of at least 0.01 (cents allowed), read by `AmountCheck` |
| "with a question" | `question`: set by `ManagerReview` on `sentBack`, shown by `FillRequest`, and by `ManagerReview` when the request returns |
| "the order number" | `orderNumber`: a required field of `Order` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the item or the reason is only spaces | `FillRequest` asks again (the engine's re-ask), saying what is missing |
| the manager sends back without a question | `ManagerReview` asks again: the source sends back "with a question" |
| the manager sends the request back | `sentBack` to `FillRequest`, then `submitted` to `ManagerReview` (loop; the source gives no bound, so none: the manager can reject, the requester can withdraw) |
| the amount was changed by an edit | `AmountCheck` comes after the manager's approval, so it reads the amount approved last |
| the amount is exactly 1000 euros | `withinThreshold`: the source says "above" |
| "Finance can approve or reject; they do not send requests back" | `FinanceReview` has `approved` and `rejected` only, no route to `FillRequest` or `ManagerReview` |
| the manager or finance rejects, or declines the form | end `rejected`, `status` `declined` |
| the requester declines the form, first or sent back | end `rejected`, `status` `withdrawn` (the source's one non-success end) |
| the orderer declines the form | end `rejected`, `status` `cancelled` (the same end) |
| "A request ends when it is ordered" | end `ordered`: `orderNumber` is set on its one route in |
| "or when anyone rejects it" | end `rejected`: `status` is set on every route in |

## Sentences moved or left out

| source | where and why |
| --- | --- |
| "Anyone on the team can ask to buy something for work" | no state: whoever starts the run is the requester, and nothing about them is checked. That they are on the team is for the host, which gives the roles |
| "Their manager" | role `manager`: who manages the requester is for the host to resolve, as the source gives no list |
| "1000 euros" | parameter `financeThreshold`, default 1000 |

Two sentences deciding one case differently: none. Outside resources: none; the shop or supplier is used by the orderer, outside the run.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillRequest` | `submitted`, `rejected` (`FillRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance (the finance team) | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed: "whoever orders") | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `AmountCheck` | `aboveThreshold`, `withinThreshold` |

## Goals

- "The request is ordered and orderNumber holds its order number" (`ordered`): `Order`; reached only after `ManagerReview` approved and, for an amount above `financeThreshold`, `FinanceReview` approved.
- "the request is rejected and status says why" (`rejected`): `declined` by `ManagerReview` or `FinanceReview`, `withdrawn` by `FillRequest`, `cancelled` by `Order`.
- `AmountCheck` serves the first: it decides whose approvals an order needs. `FillRequest` serves both: it makes the request the others judge and order.
- Actions the source assigns: "records the order number": `Order`, the orderer; "answers the question by editing the request": `FillRequest`, the requester.
