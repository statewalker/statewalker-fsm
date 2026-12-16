# MAPPING: Purchase requests → process `Purchase`

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, no agent states (every step is a person's form or a data decision).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `Purchase` (root); role `requester` | context: who starts the run |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` (form `request`: `item`, `reason`, `amount`) | person's step |
| 1a | (engine) a form schema cannot refuse text of spaces: "what they want to buy, why" must be usable | `Request` → `unusable` → `Request` | loop: asked until given |
| 1b | Request item: what to buy | variable `request.item` (written by `Request`) | data |
| 1c | Request item: why | variable `request.reason` (written by `Request`) | data |
| 1d | Request item: how much, in euros | variable `request.amount` (number, minimum 0.01, euros; written by `Request`) | data |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` (form `review`: `decision` approve / reject / sendBack, `question`, `comment`), role `manager` | person's decision (choice with text) |
| 2a | (engine) "sends it back … with a question": a send-back without a question is asked again | `Manager` → `unclear` → `Manager` | loop: asked until given |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Approval` → `sendBack` → `Request` (form pre-filled with the previous request, the question in its message) → `submitted` → `Approval/Manager` | loop driven by people (unbounded: the source sets no limit) |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/AmountCheck` (`request.amount > 1000` → `large`, else `small`) | decision from data |
| 4a | "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `Approval/Finance` (form `finance`, kind `approval`), role `finance` | person's decision (approve / reject only) |
| 4b | (engine) one exit for both approved routes | `Approval/Approved` → `approved` | pass-through |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` (form `order`: `orderNumber`), role `purchaser` (the source names no one: "whoever orders") | person acting in an outside system and reporting back |
| 5a | (engine) the order number must be usable (not spaces) | `Order` → `unusable` → `Order` | loop: asked until given |
| 6 | "A request ends when it is ordered or when anyone rejects it." | ends `ordered` and `rejected` (via `Rejected`) | ends |
| 6a | (engine) one exit for every way a request ends without an order | `Rejected` → `rejected` | pass-through |

Outside resources: none. Ordering happens in an outside purchasing system; the person who orders reports the order number through the `order` form (patterns.md: "a person who acts in an outside system and reports back"). No fake.

## Ends

| End (root event) | Required by the source | Routes into it | Checked by |
| --- | --- | --- | --- |
| `ordered` | the request was approved (by the manager; by finance too when above 1000 €) and an order number was recorded | `Order:ordered` (only after `Approval:approved`) | `Order` trigger refuses a blank number; paths check `vars.orderNumber`, `vars.managerDecision`, `vars.financeDecision` |
| `rejected` | someone rejected it | `Manager:reject` (also the manager declining the form), `Finance:reject` (also finance declining the form), `Request:withdrawn` (requester declines the form), `Order:notOrdered` (the purchaser declines the form) | each trigger assigns `rejectedBy` (`manager`, `finance`, `requester`, `purchaser`) and `rejectAnswer` (`rejected` / `declined` / `withdrawn` / `notOrdered`); paths check them |

Declines (every form can be declined):
- requester declines `request` → the requester withdraws: no end of the source fits, so it goes to the end that is not a success, `rejected`, with `rejectedBy: "requester"`, `rejectAnswer: "withdrawn"`.
- manager declines `review` → an approver who declines rejects: `rejected`, `rejectAnswer: "declined"`.
- finance declines `finance` → same: `rejected`, `rejectAnswer: "declined"`.
- purchaser declines `order` → the item is not ordered; no end fits, goes to `rejected` with `rejectedBy: "purchaser"`, `rejectAnswer: "notOrdered"`.

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| Manager sends back → requester edits → manager | people | none (source sets none) |
| `Request` unusable (item or reason only spaces) → `Request` | person | none (asked until given) |
| `Manager` sendBack without a question → `Manager` | person | none (asked until given) |
| `Order` blank order number → `Order` | person | none (asked until given) |

## People

| Person | Role | Asking state |
| --- | --- | --- |
| requester ("anyone on the team") | `requester` | `Request` |
| their manager | `manager` | `Approval/Manager` |
| the finance team | `finance` | `Approval/Finance` |
| whoever orders | `purchaser` (named after the act) | `Order` |

## Goals

Root `Purchase` outcome: "The request is ordered with an order number recorded, or it ended without an order, with who ended it."
- A request names what, why, and how much in euros → `Request`.
- The request has every approval its amount needs → `Approval` (composite).
- An order number is recorded → `Order`.
- An unordered request records who ended it → `Rejected` (reads `rejectedBy`, set by the trigger that sent it).

Composite `Approval` outcome: "The manager approved, and finance too when the amount is above 1000 €; or someone rejected it; or the manager sent it back with a question."
- The manager's decision (approve / reject / sendBack with question) → `Manager`.
- Whether finance is needed (amount > 1000) → `AmountCheck`.
- Finance's decision when needed → `Finance`.
- One `approved` exit for both routes → `Approved`.
