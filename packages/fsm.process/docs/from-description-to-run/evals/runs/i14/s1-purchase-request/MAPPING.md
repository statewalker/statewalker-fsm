# MAPPING: Purchase requests → `PurchaseRequest`

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, forms and code only (no agent state).

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | root `PurchaseRequest` | — | role `requester` = whoever starts; no eligibility check (anyone may ask). |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | person's step (form `request`) | fields `item`, `reason`, `amountEur` (number, minimum 0.01). Required contents → variable `request` {item, reason, amountEur}. |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager` | person's step (form `managerReview`, `questions` with `decision` enum) | events `approve`, `reject`, `sendBack`; the question → `question` variable and send-back reason. |
| 2a | "sends it back … with a question" (implied: the question must be given) | `Approval/Manager` → `unclear` → `Manager` | loop (asked until given) | (engine) a send-back with no (or blank) question is asked again with a note. |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Approval` `sendBack` → `Request` → `Approval/Manager` | loop (person-driven, unbounded) | the form reopens pre-filled with the previous request, its message the manager's question. The source sets no bound: none. |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount` → `Approval/Finance` | decision from data, then person's step | `amountEur > 1000` → `above1000` (Finance); `≤ 1000` → `atMost1000` (Approved). Exactly 1000 is not above. Order: Finance only after Manager approved. |
| 4a | "Finance can approve or reject; they do not send requests back." | `Approval/Finance` | form `financeReview`, kind `approval` | events `approve`, `reject` only; no send-back route. |
| 4b | (engine) several approval routes reach one outcome | `Approval/Approved` | pass-through | sends `approved`, the composite's one success exit. |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` | person's step (form `order`) | role `purchaser` (the source names nobody: "whoever orders"). A person acting in an outside system reporting back: form, no agent. `orderNumber` variable. |
| 5a | "records the order number" (implied: a real number) | `Order` → `blank` → `Order` | loop (asked until given) | (engine) an order number of only spaces is asked again. |
| 6 | "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | ends | `ordered`: `orderNumber` set, `status: "ordered"`. `rejected`: `status` and `rejectedBy` set on every route into it. |

## Otherwise / if not

- Manager: not approve → `reject` (end `rejected`) or `sendBack` (loop). Exhaustive by the enum.
- Amount "above 1000" otherwise → straight to `Approved` (no finance).
- Finance: not approve → `reject` (end `rejected`).

## Declines (patterns.md, "Declines")

Every form can be declined. The source has one non-success end, `rejected` ("anyone rejects it"):
- `request` declined (requester withdraws) → `Abandoned` → `rejected`, `status: "withdrawn"`, `rejectedBy: "requester"`.
- `managerReview` declined → an approver who declines rejects: `reject`, `status: "rejected"`, `rejectedBy: "manager"`, `managerDecision: "declined"`.
- `financeReview` declined → same: `reject`, `rejectedBy: "finance"`, `financeDecision: "declined"`.
- `order` declined (the purchaser cannot order) → `Abandoned` → `rejected`, `status: "notOrdered"`, `rejectedBy: "purchaser"`. Source's end not a success; "someone rejects it" takes a person who could not go on.

## Ends and what each requires

- `ordered` (from `Order`): `orderNumber` non-blank, `status: "ordered"`. Only route: `Order:ordered`.
- `rejected`: routes `Approval/Manager:reject`, `Approval/Finance:reject`, `Abandoned:rejected` (request or order declined). Each sets `status` and `rejectedBy`.

## Loops

1. Send-back round: `Manager:sendBack` → `Request` → `Manager` (unbounded, person-driven).
2. Asked until given: `Manager:unclear` → `Manager` (send-back without a question).
3. Asked until given: `Order:blank` → `Order` (order number blank).

## People

- requester: `Request` (asking state).
- manager: `Approval/Manager`.
- finance team: `Approval/Finance` (one answer from the role ends the state).
- purchaser ("whoever orders"): `Order`.

## Cast

Roles: `requester`, `manager`, `finance`, `purchaser`.

| State | Participants | Event → initiator |
| --- | --- | --- |
| Request | requester | `submitted`, `withdrawn` → requester |
| Approval/Manager | manager, requester | `approve`, `reject`, `sendBack`, `unclear` → manager |
| Approval/Amount | — | `above1000`, `atMost1000` → engine (data) |
| Approval/Finance | finance | `approve`, `reject` → finance |
| Approval/Approved | — | `approved` → engine |
| Order | purchaser | `ordered`, `blank`, `withdrawn` → purchaser |
| Abandoned | — | `rejected` → engine |

## Outside resources

- The ordering system/supplier where the order is placed: outside the run; the purchaser acts there and reports the order number through the form. No fake.

## Out of scope

- What happens after ordering (delivery, payment): the source ends at "ordered".

## Goals

Root outcome: "The request was ordered, with an order number recorded, or it was rejected (by the manager, by finance, or withdrawn/abandoned by the requester or purchaser), with who ended it recorded."
- request {item, reason, amountEur} recorded → `Request` (requester).
- manager's decision → `Approval/Manager` (manager).
- finance's decision when amount > 1000 → `Approval/Amount` + `Approval/Finance` (finance).
- order placed and order number recorded → `Order` (purchaser).
- who rejected / why it ended → `status`, `rejectedBy` set by `Manager`, `Finance`, `Request` decline, `Order` decline.
- Approval composite outcome "The request is approved by every approver its amount needs, rejected, or sent back with a question" → Manager, Amount, Finance, Approved.
Actions the source assigns: fill in (requester, Request), review (manager, Manager), answer by editing (requester, Request revisit), finance approval (finance, Finance), order + record number (purchaser, Order). None left to nobody.
