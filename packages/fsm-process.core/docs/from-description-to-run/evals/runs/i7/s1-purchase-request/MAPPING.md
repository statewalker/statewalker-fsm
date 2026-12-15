# Mapping: Purchase requests → `PurchaseRequest`

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, no children, no agent states (every step is a person's form or a decision from data).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (root); ask addressed to role `requester` | context: who starts it |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` (form `request`: `item`, `reason`, `amountEur`) → variable `request` | a person's step |
| 2 | "Their manager reviews the request." | `Approval/Manager` (form `review`) | a person's decision |
| 2a | "The manager approves it" | `Manager` → `approve` → `Amount` | decision branch |
| 2b | "rejects it" | `Manager` → `reject` → end `reject` (`status: "rejectedByManager"`) | decision branch |
| 2c | "or sends it back to the requester with a question." | `Manager` → `sendBack` (`facts.reason` = the question, variable `question`) → `Request` | decision branch / loop |
| 2d | (engine) a send-back needs a question: "with a question" | `Manager` → `unusable` → `Manager` (asked until given; `managerNote` shown in the re-asked form) | loop (asked until given) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request" | `Request` again: form `request` re-opened pre-filled with `request`, the question as its message | a person's step (loop body) |
| 3a | "and then it goes back to the manager." | `["Request","submitted","Approval"]` → `Manager` (first state of `Approval`) | loop |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount`: `amountEur > 1000` → `overLimit` → `Finance`; else `withinLimit` → `Approved` (variable `route`) | a decision from data |
| 4a | "Finance can approve or reject" | `Approval/Finance` (form `finance`, kind `approval`, role `finance`): `approve` → `Approved`, `reject` → end `reject` (`status: "rejectedByFinance"`) | a person's decision |
| 4b | "they do not send requests back." | `Finance` has no send-back event (approval form: approve / reject only) | constraint |
| 4c | (engine) several inner paths to one outcome | `Approval/Approved` → `approved` | pass-through |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` (form `order`, role `purchaser`, field `orderNumber`) → variable `orderNumber`, `status: "ordered"` | a person acting in an outside system and reporting back |
| 6 | "A request ends when it is ordered" | end `ordered` | end |
| 7 | "or when anyone rejects it." | end `reject` | end |

## Ends

| End (root event) | Reached from | Required by the source | Checked on every route in |
| --- | --- | --- | --- |
| `ordered` | `Order` answered | the request was approved by the manager (and by finance above 1000 €), and the order number is recorded | `Order` is only reached through `Approval/Approved`, which is only reached from `Manager:approve` (+ `Finance:approve` when `amountEur > 1000`); `orderNumber` is required (minLength 1) in the form |
| `reject` | `Manager:reject`, `Finance:reject`, and every declined form (below) | someone did not approve; no order | `status` names who (`rejectedByManager`, `rejectedByFinance`, `withdrawn`, `notOrdered`); `orderNumber` never set |

Declined forms (every form can be declined; patterns.md "A person fills something in"):

- `request` declined (the requester withdraws): fits no named end → the non-success end `reject` with `status: "withdrawn"`.
- `review` declined by the manager: an approver who declines rejects → `reject`, `status: "rejectedByManager"`, `managerDecision: "declined"`.
- `finance` declined: an approver who declines rejects → `reject`, `status: "rejectedByFinance"`, `financeDecision: "declined"`.
- `order` declined (the purchaser cannot order): fits no named end → `reject` with `status: "notOrdered"`.

## Loops

- **Send back** (person-driven, unbounded: the source gives no bound): `Manager:sendBack` → `Request` → `Approval/Manager`. Amount re-checked each round (an edit can cross 1000 €).
- **Send back without a question** (asked until given): `Manager:unusable` → `Manager`.

## People

| Person | Asking state | Role (addressee) |
| --- | --- | --- |
| requester | `Request` | `requester` |
| manager ("their manager") | `Approval/Manager` | `manager` |
| finance team | `Approval/Finance` | `finance` |
| whoever orders | `Order` | `purchaser` |

## Outside resources

- The supplier / ordering system: out of run. The person who orders acts there and reports the order number back through the `order` form (patterns.md: no agent, no fake).
- No repository, tracker or files.

## Out of scope

- What happens after ordering (delivery, payment): the source stops at "ordered".

## Goals

Root outcome: "The request is ordered with an order number recorded, or it was rejected (by the manager, by finance, or by a declined form)."

- "a request names an item, a reason and an amount in euros" → `Request`.
- "the manager approved it" → `Approval/Manager` (`approve`).
- "finance approved it when the amount is above 1000 €" → `Approval/Amount` (route) + `Approval/Finance`.
- "approval is complete" (one exit) → `Approval/Approved`.
- "the order number is recorded" → `Order`.
- "rejected by someone" → `Manager` / `Finance` (`reject`), declines in every form.

`Approval` outcome: "The request is approved by everyone its amount needs, rejected, or sent back with a question."

- approved by the manager → `Manager`; by finance above 1000 € → `Amount`, `Finance`; one exit → `Approved`; rejected → `Manager`, `Finance`; sent back with a question → `Manager` (`sendBack`, with `unusable` keeping the question non-empty).

Every child serves a fact; every fact has a child.
