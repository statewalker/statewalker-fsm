# MAPPING — Purchase requests → `PurchaseRequest`

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`, no children, no agent states (every step is a person's or a decision on data).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (root), addressee role `requester` | context: who starts the run |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` (form `request`: `item`, `reason`, `amountEur`) | person's step |
| 1a | — item: "what they want to buy" | `request.item` → variable `request` | form field |
| 1b | — item: "why" | `request.reason` → variable `request` | form field |
| 1c | — item: "how much it costs (in euros)" | `request.amountEur` (number ≥ 0) → variable `request` | form field |
| 2 | "Their manager reviews the request." | `Approval/Manager` (form `review`, role `manager`), message shows the request | person's step |
| 2a | "The manager approves it, rejects it, or sends it back to the requester with a question." | `Manager` events `approve`, `reject`, `sendBack` (a `questions` form with a `decision` enum + `question`) | decision by a person (choice with text) |
| 2b | (engine) "sends it back … with a question": a send-back with no question is unusable | `Manager` event `unclear` → `Manager` again, `note` shown | asked until given (loop) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request" | `Approval` `sendBack` → `Request` (form pre-filled with the previous `request`, message = the manager's question via `previousReason`) | loop (person-driven, unbounded: the source gives no bound) |
| 3a | "and then it goes back to the manager." | `Request` `submitted` → `Approval` → `Manager` | loop continues |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it" | `Approval/Amount` events `large` (> 1000) / `small` (≤ 1000) | decision on data |
| 4a | "after the manager does" | `Manager` `approve` → `Amount` → `Finance` | order |
| 4b | "Finance can approve or reject; they do not send requests back." | `Approval/Finance` (form `finance`, kind `approval`, role `finance`), events `approve`, `reject` | person's step (no send-back) |
| 4c | (engine) several inner approvals reach one outcome | `Approval/Approved` → `approved`; `Approval/Rejected` → `rejected` | pass-through leaves |
| 5 | "Once approved, the request is ordered" | `Order` (form `order`, role `purchaser`: the source gives ordering to no one, "whoever orders") | person acting in an outside system and reporting back |
| 5a | "whoever orders records the order number." | `Order` → variable `orderNumber` (non-blank; blank → `unusable`, asked again) | form field; asked until given (loop) |
| 6 | "A request ends when it is ordered" | root end `ordered` (from `Order`) | end |
| 6a | "or when anyone rejects it." | root end `rejected` (from `Approval/Rejected`: manager or finance) | end |
| 7 | (engine) the requester declines the `request` form (withdraws) | `Request` `withdrawn` → `Unfinished` → `rejected`, `status: "withdrawn"` | decline → the source's non-success end (patterns.md) |
| 8 | (engine) the purchaser declines the `order` form | `Order` `notOrdered` → `Unfinished` → `rejected`, `status: "notOrdered"` | decline → the source's non-success end |
| 9 | (engine) the manager / finance declines its form | read as a rejection (`managerDecision` / `financeDecision: "declined"`) → `Rejected` | decline of an approver = reject (patterns.md) |

No sentence is out of scope. No outside resource: ordering happens in an outside system the purchaser uses by hand and reports back (`orderNumber`); no fake needed.

## People

| Person (source) | Asking state | Role |
| --- | --- | --- |
| the requester | `Request` (form `request`) | `requester` |
| their manager | `Approval/Manager` (form `review`) | `manager` |
| the finance team | `Approval/Finance` (form `finance`) | `finance` |
| whoever orders | `Order` (form `order`) | `purchaser` (named after the act) |

## Done-when

| Item | Done when (source) | Trigger that checks it |
| --- | --- | --- |
| request | "fills in what … why … how much (in euros)" | schema requires `item`, `reason` (minLength 1), `amountEur` (number ≥ 0); `Request` trigger also refuses blank text (spaces) → `unusable` back to `Request` |
| manager review | approves / rejects / sends back "with a question" | `Manager`: `sendBack` needs a non-blank `question`, else `unclear` |
| finance | "must also approve it" when > 1000 | `Amount` (`amountEur > 1000`) then `Finance` |
| order | "records the order number" | `Order`: non-blank `orderNumber`, else `unusable` |

## Ends

| End | Source requires | Routes into it | Checked |
| --- | --- | --- | --- |
| `ordered` | approved (manager, and finance above 1000) and an order number recorded | `Order` `ordered` only | `orderNumber` set (trigger), `status: "ordered"` |
| `rejected` | "anyone rejects it" | `Manager` `reject` (incl. declined form), `Finance` `reject` (incl. declined), via `Rejected`; overrides: `Request` declined (`withdrawn`), `Order` declined (`notOrdered`) via `Unfinished` | `status` says which (`rejected` / `withdrawn` / `notOrdered`), `rejectedBy` says who (`manager` / `finance`) |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| send back: `Manager` → `Request` → `Manager` | manager + requester | none (source gives none; person-driven) |
| `Manager` `unclear` (send back without a question) | manager | none (asked until given) |
| `Request` `unusable` (blank text) | requester | none (asked until given) |
| `Order` `unusable` (blank order number) | purchaser | none (asked until given) |

## Goals

Root outcome: "The request is ordered with an order number recorded, or it is rejected (by the manager or finance, or withdrawn / not ordered), and `status` says which."
- request filled in → `Request`
- approved by every approver the amount needs → `Approval` (outcome: "The request is approved by the manager, and by finance when above 1000 euros, or rejected, or sent back with a question.")
  - manager's decision → `Manager`
  - finance needed or not → `Amount`
  - finance's decision → `Finance`
  - one exit for approval → `Approved`; one for rejection → `Rejected`
- order number recorded → `Order`
- withdrawn / not ordered ends on `rejected` → `Unfinished`

Every child serves a fact above.
