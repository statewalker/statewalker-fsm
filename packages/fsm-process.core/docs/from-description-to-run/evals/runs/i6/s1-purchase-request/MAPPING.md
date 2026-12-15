# MAPPING — Purchase requests → `Purchase`

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `Purchase`, no children, no agent states.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `Purchase` (root); addressee role `requester` | context: who starts it |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` (form `request`: `item`, `reason`, `amountEur`) → variable `request` | a person's step |
| 2 | "Their manager reviews the request." | `Approval/Manager` (form `review`) | a person's step |
| 2a | "The manager approves it, rejects it, or sends it back to the requester with a question." | `Manager` events `approve`, `reject`, `sendBack` (form `decision` enum + `question`) → variables `managerDecision`, `question` | a decision by a person |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request" | `Approval` exits `sendBack` → `Request` again; the form is pre-filled with the previous `request` and shows the question (`previousReason`) | loop |
| 3a | "and then it goes back to the manager." | `Request` `submitted` → `Approval` → `Manager` | loop (return) |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount` (data decision on `request.amountEur`: `> 1000` → `large`, else `small`) → `Approval/Finance` (form `finance`, kind `approval`) | a decision from data + a person's step |
| 4a | "Finance can approve or reject; they do not send requests back." | `Finance` events `approve`, `reject` only (approval form, no send-back) → variable `financeDecision` | a decision by a person |
| 4b | (engine) one exit for both approval routes ("after the manager does" / small amounts) | `Approval/Approved` → `approved` | (engine) pass-through |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` (form `order`, role `purchaser`) → variable `orderNumber`; the ordering itself happens in an outside system (person acts and reports back, patterns.md) | a person's step (records an outside action) |
| 6 | "A request ends when it is ordered or when anyone rejects it." | root ends `ordered`, `reject` | ends |

## Ends

- `ordered` — `Order` recorded the order number.
- `reject` — the request was not approved, from:
  - `Approval/Manager` `reject` (manager rejects);
  - `Approval/Finance` `reject` (finance rejects);
  - every declined form (see below).

## Loops

- Send back: `Manager` `sendBack` → leaves `Approval` → `Request` (pre-filled, shows the question) → `submitted` → `Approval/Manager`. Unbounded: the source gives no limit, and people drive it (the manager can always approve or reject; the requester can decline).

## Declined forms (every form can be declined)

| Form | State | Goes to | Why |
| --- | --- | --- | --- |
| `request` | `Request` | `reject` | the requester withdraws; the source names only "ordered" and "anyone rejects it": the requester declining their own request is the requester rejecting it |
| `review` | `Manager` | `reject` | an approver who declines rejects (patterns.md) |
| `finance` | `Finance` | `reject` | an approver who declines rejects |
| `order` | `Order` | `reject` | the purchaser declines to order: the request is not ordered; "rejected" is the only other end the source names |

Each decline sets its decision variable to `declined` (`requestStatus`, `managerDecision`, `financeDecision`, `orderStatus`) so paths can tell a decline from an explicit reject.

## People

| Person | Asking state | Role |
| --- | --- | --- |
| the requester | `Request` (form `request`) | `requester` |
| their manager | `Approval/Manager` (form `review`) | `manager` |
| the finance team | `Approval/Finance` (form `finance`) | `finance` |
| whoever orders | `Order` (form `order`) | `purchaser` |

## Outside resources

- The shop / purchasing system where the order is placed: not called by the process. The person who orders acts there and records the order number in the `order` form (patterns.md, "a person who acts in an outside system and reports back"). No parameter, no fake.

## Goals

Root `Purchase` outcome: "The request is ordered with an order number, or someone rejected it."
- the request is described (item, reason, amount in euros) — `Request`
- the request is approved by everyone its amount needs — `Approval`
- the request is ordered with an order number — `Order`
- or someone rejected it — `Request` (withdraw), `Approval` (`Manager`/`Finance` reject), `Order` (decline)

Composite `Approval` outcome: "The manager approved, and finance too when the amount is above 1000 euros; or someone rejected it; or the manager sent it back with a question."
- the manager approved / rejected / sent back with a question — `Manager`
- the amount decides whether finance must also approve — `Amount`
- finance approved or rejected (amount > 1000) — `Finance`
- one exit for "approved" — `Approved`

Every fact has a child; every child serves a fact.
