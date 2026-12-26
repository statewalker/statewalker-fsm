# MAPPING

Source: `source.md`, "Purchase requests". One process, `PurchaseRequest`; no agent, child, timer or outside system.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest`, started by the requester; first state `FillRequest` | the start, open to any team member (role `requester`) |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `FillRequest` | a person's step (form `request`), re-asked until what and why are not blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a person's choice with text (form `managerReview`) |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `FillRequest` again: the form shows the question and opens filled with the request; then `ManagerReview` again | a loop between two people |
| "When the amount is above 1000 euros" | `CheckAmount` | a decision from data (`amount` above `financeThreshold`, 1000 by default) |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's approval (form `financeReview`), with no send-back |
| "Once approved, the request is ordered: whoever orders records the order number." | `PlaceOrder` | a person's step (form `order`): they order outside the process, then record the number |
| "A request ends when it is ordered or when anyone rejects it." | the ends `ordered` and `rejected` | ends |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `item`, a required field; shown to `ManagerReview`, `FinanceReview`, `PlaceOrder` |
| "why" | `why`, a required field; shown to the same three |
| "how much it costs (in euros)" | `amount`, a required number of at least 0.01, cents allowed; shown to the same three, read by `CheckAmount` |
| "with a question" | `question`, required by the `sentBack` rule; shown to `FillRequest`, and to `ManagerReview` when the request returns |
| "the order number" | `orderNumber`, a required field; an output of the process |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| what or why given as spaces only | (engine) `reask`: `FillRequest` asks again, saying what is missing; unbounded, the requester may decline |
| "sends it back to the requester with a question" | `ManagerReview` `sentBack` to `FillRequest`; `submitted` returns to `ManagerReview`. Loop, unbounded: the source sets no limit, and either person can end it |
| the request resubmitted unchanged after a question | `FillRequest` `submitted`: accepted, and the manager, who sees the question beside the request, decides again |
| sent back without a question | (engine) `reask`: `ManagerReview` asks again for the question |
| the amount changed while answering a question | `CheckAmount` runs after the manager's approval, on the amount last submitted |
| amount above the threshold | `CheckAmount` `aboveThreshold` to `FinanceReview` |
| amount of exactly 1000 euros, or less | `CheckAmount` `withinThreshold` to `PlaceOrder` ("above 1000" excludes 1000) |
| the manager rejects the request, or declines the form | `ManagerReview` `rejected`: end `rejected`, `status` `rejectedByManager` |
| finance rejects the request, or declines the form | `FinanceReview` `rejected`: end `rejected`, `status` `rejectedByFinance` |
| the requester declines the form, on the first visit or after a send-back (not in the source) | `FillRequest` `rejected`: end `rejected`, `status` `withdrawn` |
| an order number of spaces only | (engine) `reask`: `PlaceOrder` asks again |
| the orderer declines the form (not in the source) | `PlaceOrder` `rejected`: end `rejected`, `status` `cancelled` |
| success | `PlaceOrder` `ordered`: end `ordered`, `status` `ordered` |

Every route into `ordered` passes `ManagerReview` `approved`, and also `FinanceReview` `approved` when the amount is above the threshold.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillRequest` | `submitted`, `rejected` (`FillRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed: "whoever orders") | `PlaceOrder` | `ordered`, `rejected` (`PlaceOrder`) |
| (decision) | `CheckAmount` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome "status says how the request ended": at `ordered`, `PlaceOrder`; at `rejected`, the state that ended it (`FillRequest`, `ManagerReview`, `FinanceReview` or `PlaceOrder`).
- "orderNumber holding its order number" (`ordered`): `PlaceOrder`.
- "naming who stopped it" (`rejected`): `status` `withdrawn`, `rejectedByManager`, `rejectedByFinance` or `cancelled`, from the same four states.
- "through its approvals": `ManagerReview`, and `FinanceReview` when `CheckAmount` finds the amount above the threshold. `CheckAmount` serves this fact.
- The action "whoever orders records the order number": `PlaceOrder`, role orderer.
