# MAPPING: Purchase requests → `PurchaseRequest`

One process, `PurchaseRequest`, no agent states (every step is a person's step or a data decision).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | (who may start the run; role `requester`) | context, no state |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` (form `request`, role `requester`): `item`, `reason`, `amountEur` → variable `request` | a person's step |
| 1a | (engine) an amount that is not a positive number cannot be routed by step 4 | `Request` → `unusable` → `Request` with a note | loop (asked until given) |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` (form `managerReview`, role `manager`, `decision` approve/reject/sendBack + `question`) | a person's step (choice with text) |
| 2a | "sends it back … with a question" (a send-back must carry a question) | `Manager` → `unclear` → `Manager` | loop (asked until given) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Approval` → `sendBack` → `Request` (form pre-filled with the previous request, message shows the question), `Request` → `submitted` → `Approval` (enters at `Manager`) | loop driven by people, unbounded (the source sets no bound) |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount` (data decision on `request.amountEur`: `overLimit` > 1000, `withinLimit` ≤ 1000) | a decision |
| 4a | "the finance team must also approve it … Finance can approve or reject; they do not send requests back." | `Approval/Finance` (form `financeReview`, kind `approval`, role `finance`) | a person's step |
| 4b | (engine) one exit for every approval route | `Approval/Approved` → `approved` | engine pass-through |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` (form `order`, role `purchaser` — the source gives the step to no one) → variable `orderNumber` | a person's step (acts in an outside system, reports back) |
| 5a | (engine) an empty order number is no order number | `Order` → `noOrderNumber` → `Order` | loop (asked until given) |
| 6 | "A request ends when it is ordered or when anyone rejects it." | ends `ordered` (from `Order`) and `rejected` (from `Rejected`) | ends |
| 6a | (engine) every route to "rejected" ends in one leaf | `Rejected` → `rejected` | engine pass-through |

## Ends

| End (root event) | What the source requires | Routes into it | Checked by |
| --- | --- | --- | --- |
| `ordered` | the request was approved by every approver its amount needs, and "whoever orders records the order number" | `Order` `ordered` (after `Approval` `approved`) | variable `orderNumber` (non-empty), `status: "ordered"`; `financeDecision` set when amount > 1000 |
| `rejected` | "anyone rejects it": who rejected is recorded | `Manager` `reject` / form declined (`rejectedBy: "manager"`), `Finance` `reject` / form declined (`rejectedBy: "finance"`), `Request` declined (`status: "withdrawn"`, `rejectedBy: "requester"`), `Order` declined (`status: "notOrdered"`, `rejectedBy: "purchaser"`) | `status` + `rejectedBy` variables |

Declines (every form can be declined):
- the manager or finance declines the review form → they reject (an approver who declines rejects): `status: "rejected"`.
- the requester declines (first form or an edit after a send-back) → no end fits; it goes to the source's non-success end `rejected` with `status: "withdrawn"`.
- the purchaser declines the order form → no end fits; `rejected` with `status: "notOrdered"`.

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `Approval` `sendBack` → `Request` → `Approval` (Manager asks, requester edits) | people | none in source: unbounded |
| `Request` `unusable` → `Request` (amount not a positive number) | requester | unbounded (person) |
| `Manager` `unclear` → `Manager` (send back with no question) | manager | unbounded (person) |
| `Order` `noOrderNumber` → `Order` (empty order number) | purchaser | unbounded (person) |

## People

| Person | Asking state(s) | Role |
| --- | --- | --- |
| requester | `Request` (first and every edit) | `requester` |
| manager ("their manager") | `Approval/Manager` | `manager` |
| finance team | `Approval/Finance` | `finance` |
| whoever orders (not named) | `Order` | `purchaser` (named after the act) |

## Outside resources

- The ordering system (shop, supplier) where the item is ordered: outside the run. The purchaser acts there and reports back the order number through a form (patterns.md, "a person who acts in an outside system"): no agent, no fake.
- None else (no repository, tracker or files).

## Out of scope

- What happens after the item is ordered (delivery, payment): the process ends at `ordered`.

## Goals

Root `PurchaseRequest` outcome: "The request is ordered with a recorded order number, or rejected with who rejected it recorded."
- "the request states item, reason and amount in euros" → `Request`.
- "the request is approved by the manager" → `Approval/Manager`.
- "requests above 1000 euros are also approved by finance, after the manager" → `Approval/Amount`, `Approval/Finance`.
- "a single approved exit" → `Approval/Approved` (engine).
- "ordered with a recorded order number" → `Order`.
- "rejected with who rejected it recorded" → `Rejected` (with `rejectedBy`/`status` set by the rejecting trigger).

Composite `Approval` outcome: "The request is approved by every approver its amount needs, rejected by one of them, or sent back to the requester with a question."
- "approved by the manager / sent back with a question / rejected by the manager" → `Manager`.
- "which approvers the amount needs" → `Amount`.
- "approved or rejected by finance above 1000 euros" → `Finance`.
- "one approved exit" → `Approved`.
