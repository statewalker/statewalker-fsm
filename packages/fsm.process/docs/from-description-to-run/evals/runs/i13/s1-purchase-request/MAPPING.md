# MAPPING: Purchase requests → `PurchaseRequest`

One process, `PurchaseRequest`, forms only (no agent states, no outside system touched by code).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| - | --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | (start) | context | Anyone can start a run; the starter is the `requester` role. |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | person's step (form `request`, role `requester`) | One form: `item`, `reason`, `amountEur` (all required in the schema). Assigns `request`. |
| 2 | "Their manager reviews the request." | `Approval/Manager` | person's step (form `review`, role `manager`) | The form shows the request in its message. |
| 2a | "The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` | decision with text | `decision` enum `approve`/`reject`/`sendBack` + `question`; events `approve`, `reject`, `sendBack`. |
| 3 | "A request sent back goes to the requester again," | `Approval` → `Request` | loop (person-driven) | `["Approval","sendBack","Request"]`; the question is the send-back reason (`facts.reason`) and `question` variable. Unbounded: the source gives no limit and a person drives it. |
| 3a | "who answers the question by editing the request," | `Request` (2nd+ visit) | person's step | Same form, pre-filled with the last request (`default`), the manager's question in its message. The edit *is* the answer: no separate answer field. |
| 3b | "and then it goes back to the manager." | `Request` → `Approval/Manager` | transition | `["Request","submitted","Approval"]` enters at `Manager` every time. |
| 4 | "When the amount is above 1000 euros," | `Approval/Amount` | decision from data | `amountEur > financeThresholdEur` (parameter, default 1000, the source's value). Exactly 1000 is not "above": no finance. Events `overThreshold`, `withinThreshold`. |
| 4a | "the finance team must also approve it after the manager does." | `Approval/Finance` | person's step (form `finance`, kind `approval`, role `finance`) | Reached only after `Manager:approve` and `Amount:overThreshold`. |
| 4b | "Finance can approve or reject; they do not send requests back." | `Approval/Finance` | decision | Events `approve`, `reject` only; no send-back route. |
| 5 | "Once approved, the request is ordered:" | `Approval/Approved` → `Order` | pass-through + person's step | `Approved` (engine) gathers both approval routes into one exit `approved`. |
| 5a | "whoever orders records the order number." | `Order` (form `order`, role `purchaser`) | person's step, acting outside the run | "whoever" is given to no one: role `purchaser` (patterns.md). Records `orderNumber` (required, minLength 1). Ordering itself happens in the outside shop: out of run; the form records the result. |
| 6 | "A request ends when it is ordered" | end `ordered` | end | Requires `orderNumber` set: checked on every path ending `ordered`. |
| 6a | "or when anyone rejects it." | end `rejected` | end | Reached from `Manager:reject`, `Finance:reject`, and every decline (below). Requires `status` naming who stopped it (`rejectedByManager`, `rejectedByFinance`, or a decline value). |

## Rows the engine needs

| Row | Serves |
| --- | --- |
| `Approval` composite (engine) | groups steps 2 and 4 ("the manager reviews", "finance must also approve"): one exit per outcome (`approved`, `rejected`, `sendBack`). |
| `Approval/Approved` pass-through (engine) | "Once approved": both approval routes (within threshold, finance approve) leave through one `approved`. |
| `Manager` `unclear` → `Manager` (engine, asked until given) | "sends it back ... with a question": a send-back with an empty (spaces) question is asked again with a note. |
| `Withdrawn` pass-through (engine) | requester's decline → the root end `rejected` (see Declines). |

## "Otherwise" / "if not"

- Amount not above 1000 → `withinThreshold` → `Approved` (no finance). Source: finance only "when the amount is above 1000".
- Manager does not approve → `reject` (end) or `sendBack` (loop). Finance does not approve → `reject` (end).

## Loops

- **Send back** (Manager → Request → Manager): person-driven, unbounded (the source sets no bound). Paths: one round; one exact repeat (same question, unchanged request).
- **Asked until given** (Manager `sendBack` with a blank question → Manager again): path with the blank question twice, then a usable one.

## Declines (every form can be declined)

| Form | Where it goes | Why |
| --- | --- | --- |
| `request` (requester, 1st or later visit) | `Withdrawn` → `rejected`, `status: "withdrawn"` | the source's non-success end; the requester could not go on (patterns.md, Declines, third bullet). |
| `review` (manager) | `rejected`, `status: "managerDeclined"` | an approver who declines rejects. |
| `finance` (finance) | `rejected`, `status: "financeDeclined"` | an approver who declines rejects. |
| `order` (purchaser) | `rejected`, `status: "notOrdered"` | only non-success end; the request was approved but nobody ordered it. |

## Persons

- requester: `Request` (asking state). Same person on later visits (role `requester`).
- manager: `Approval/Manager` (role `manager`).
- finance team: `Approval/Finance` (role `finance`).
- whoever orders: `Order` (role `purchaser`, named by us).

## Outside resources

- The shop / supplier where the order is placed: outside the run; the purchaser acts there and reports the order number through the `order` form. No fake needed (no agent, no code touches it).

## Out of scope

- What happens after the order (delivery, invoice, payment): after the process ends.

## Goals

Root outcome: "The request is ordered with an order number recorded, or it is rejected (by the manager, by finance, or by a decline) with `status` saying who stopped it."

- "the request names item, reason and amount" ← `Request`.
- "manager's approval, or a rejection / send-back" ← `Approval/Manager`.
- "finance approval when above the threshold" ← `Approval/Amount` (route) + `Approval/Finance`.
- "approved exit" ← `Approval/Approved`.
- "order number recorded" ← `Order`.
- "status says who stopped it" ← `Manager` (reject/decline), `Finance` (reject/decline), `Withdrawn` (requester decline), `Order` (purchaser decline).

`Approval` outcome: "The request is approved by the manager and, when its amount is above the threshold, by finance; or rejected; or sent back with a question."
- manager approved ← `Manager`; finance approved when above ← `Amount` + `Finance`; one exit ← `Approved`; rejected ← `Manager`/`Finance`; sent back with question ← `Manager`.
