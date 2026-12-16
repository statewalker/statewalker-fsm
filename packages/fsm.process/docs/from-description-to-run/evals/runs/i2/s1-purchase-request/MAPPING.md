# MAPPING — Purchase requests → `Purchase`

Source: `scenarios/s1-purchase-request/source.md`. One process, `Purchase`, no children.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Purchase/Request` | a person's step (form `details`: item, reason, amount in EUR) |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Purchase/Approval/Manager` | a person's decision (form `decide`: decision approve / reject / sendBack + question) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Purchase/Request` (revisited, shows the question), then `Approval/Manager` again | loop (send back) |
| 4a | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Purchase/Approval/Route` | a decision from data (amount > 1000 → `large`, else `small`) |
| 4b | "Finance can approve or reject; they do not send requests back." | `Purchase/Approval/Finance` | a person's decision (form `finance`, kind `approval`) |
| 4c | (engine) serves "Once approved" — one exit for both approval paths (manager only, manager + finance) | `Purchase/Approval/Approved` | code (router leaf sending `approved`) |
| 2–4 | (engine) groups the approval chain, serves "Once approved" / "anyone rejects it" | `Purchase/Approval` | composite |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Purchase/Order` | a person's step (form `order`: orderNumber) |

## Ends

| End | Source | Root event |
| --- | --- | --- |
| Ordered | "A request ends when it is ordered" | `ordered` (from `Order`) |
| Rejected by the manager | "or when anyone rejects it" | `reject` (from `Approval/Manager`, bubbled out of `Approval`) |
| Rejected by finance | "or when anyone rejects it" | `reject` (from `Approval/Finance`, bubbled out of `Approval`) |

## Loops

| Loop | Source | Edges |
| --- | --- | --- |
| Send back | "sends it back to the requester with a question … then it goes back to the manager" | `Manager --sendBack--> (leave Approval)`, `Approval --sendBack--> Request`, `Request --submitted--> Approval` (enters at `Manager`). Unbounded: the source sets no limit. |

## Outside resources

None. The source names no system: the order is placed outside the process and only its number is recorded (form `order`). Requester, manager, finance and "whoever orders" are people answering forms (addressee roles `requester`, `manager`, `finance`, `buyer`).

## Goals (step 3)

`Purchase` — outcome: "The request is ordered with an order number, or rejected."
- "ordered with an order number" ← `Order` (variable `orderNumber`).
- "rejected" ← `Approval` exiting on `reject`.
- `Request` serves both: produces `request` (item, reason, amount) that `Approval` decides on.

`Approval` — outcome: "The request is approved by every approver its amount needs, or rejected."
- "approved by the manager" ← `Manager` (`managerDecision` = approve).
- "approved by finance when amount > 1000" ← `Route` (decides whether finance is needed) + `Finance` (`financeDecision`).
- "approved" exit ← `Approved` (single `approved` exit for both paths).
- "rejected" ← `Manager` or `Finance` sending `reject`.
- "sent back" (not an outcome of Approval but its third exit, serving the loop) ← `Manager` sending `sendBack`.
Every child serves a fact: Manager, Route, Finance, Approved.

## Decisions on ambiguities

1. "above 1000 euros" → strictly greater: 1000.00 goes to the manager only; 1000.01 needs finance.
2. The send-back loop has no limit in the source → unbounded.
3. After a send back the manager reviews again from scratch (and the finance check is redone on the edited amount), since the edit may change the amount.
4. A declined form (cancel) is not in the source: no cancel end was added; the source names only two ends.
5. "whoever orders" → one person's form (`order`, addressee role `buyer`), not an outside API.
