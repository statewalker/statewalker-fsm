# MAPPING: purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`; no children, no agent, no outside system, no timer. Its five states are flat: they share only the root's cells (`what`, `why`, `amount`, `question`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `Request` | who may start a run: the requester; the chart checks no membership (in `RESULT.md`) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step: a form with `what`, `why`, `amount`, all required |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a person's decision: `approve`, `reject`, `sendBack` with a `question` |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Request` | the same form, showing `question`, pre-filled with the last answer; then `ManagerReview` again |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount` | a decision from data: `amount` against the parameter `financeThreshold` (default 1000), after every manager approval |
| "Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's decision with two options only |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step: a form with `orderNumber` |
| "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | the two ends |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `what`, a required field of `Request` |
| "why" | `why`, a required field of `Request` |
| "how much it costs (in euros)" | `amount`, a required number, 0 or more, of `Request` |
| "with a question" | `question`, tested by the `sentBack` rule of `ManagerReview`, shown by `Request` |
| "the order number" | `orderNumber`, a required field of `Order` |

## Done when, otherwise, ends, loops

| row | rule or route |
| --- | --- |
| the request is filled in | `submitted`: `what` and `why` not blank, `amount` by the schema; else asked again |
| the amount is not above 1000 (the "when" not met; exactly 1000 is not above) | `withinThreshold`: straight to `Order` |
| sent back without a question | asked again: the manager writes one, or chooses otherwise |
| loop: sent back, edited, reviewed again | `ManagerReview` `sentBack` to `Request`, `submitted` to `ManagerReview`; unbounded, as the source sets no limit |
| loops: a blank answer asked again | the engine's `reask` on `Request`, `ManagerReview`, `Order`; unbounded, the person may decline |
| end `ordered` | the source requires the approvals and the order number: the manager's on every route in, finance's when above the threshold, `orderNumber` tested by the rule |
| end `rejected` | "anyone rejects it": from `ManagerReview` and `FinanceReview`; also the declines of `Request` and `Order` (engine), `status` naming the cause |
| a form declined (engine; every form can be) | the reviewers' decline rejects; the requester's withdraws the request; the orderer's leaves it not ordered: all `rejected` |

No two sentences decide one case differently. No outside resource: the order is placed by a person outside the run, who reports its number.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `Request` | `submitted`, `rejected` (`Request`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed) | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- "ordered, with its order number in orderNumber" (`ordered`): `Order` (the number, status), from `Request` (what, why, amount).
- "every approval its amount needs given before" (`ordered`): `ManagerReview` (the manager's approval), `CheckAmount` (whether finance's is needed), `FinanceReview` (finance's approval, when the amount is above the threshold).
- "not ordered, with who stopped it" (`rejected`): `ManagerReview`, `FinanceReview`, `Request` (withdrawn), `Order` (notOrdered), each setting status.
- Action "answers the question by editing the request": `Request`, the requester. Action "records the order number": `Order`, the orderer.
