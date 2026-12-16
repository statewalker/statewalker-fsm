# Mapping: Purchase requests → `PurchaseRequest`

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`, no children, no agent states (every step is a person's).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | `Request` (addressed to role `requester`) | context: who starts the run |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request`, form `request` (`item`, `reason`, `amountEur`) → variable `request` | person's step |
| 1a | (engine) a text of spaces in `item` or `reason` is not "filled in" | `Request` → `incomplete` → `Request` | asked until given (loop) |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/Manager`, form `review` (`decision` approve / reject / sendBack, `question`) | person's step + decision |
| 2a | (engine) "sends it back … with a question": a send-back with no question is asked again | `Manager` → `unclear` → `Manager` | asked until given (loop) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Approval` `sendBack` → `Request` (form pre-filled with `request`, message = the question) → `Approval/Manager` | loop (person-driven, unbounded: the source gives no bound) |
| 4 | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount` (data decision on `request.amountEur`: `overLimit` when > 1000, `withinLimit` otherwise) | decision from data |
| 4a | "Finance can approve or reject; they do not send requests back." | `Approval/Finance`, form `finance` (kind `approval`, role `finance`) | person's step |
| 4b | (engine) several inner paths reach "approved" | `Approval/Approved` → `approved` | pass-through (engine) |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order`, form `order` (role `purchaser`, `orderNumber`) → variable `orderNumber` | person acting in an outside system and reporting back |
| 5a | (engine) "records the order number": a blank number is not recorded | `Order` → `incomplete` → `Order` | asked until given (loop) |
| 6 | "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | ends |

Order of work: none beyond the numbered sequence.

## Done-when checks

| Item | Done when | Checked by |
| --- | --- | --- |
| request | item, reason and an amount in euros given | form schema (`amountEur` number ≥ 0, required fields) + trigger `Request` (no blank text) |
| manager review | approve, reject, or a send-back that carries a question | trigger `Manager` |
| finance review (only amount > 1000) | approve or reject | trigger `Finance` |
| amount route | `amountEur > 1000` → Finance, else straight to approved | trigger `Amount` |
| order | an order number (non-blank) recorded | trigger `Order` |

## Ends

| End | Source requires | Routes into it | Variables set |
| --- | --- | --- | --- |
| `ordered` | ordered, with the order number recorded | `Order` `ordered` | `orderNumber`, `status: "ordered"` |
| `rejected` | someone rejected it | `Approval/Manager` reject, `Approval/Finance` reject | `status: "rejected"`, `rejectedBy: "manager" \| "finance"` |
| `rejected` (decline) | — (not named by the source) | requester declines the form → `Withdrawn` → `rejected` | `status: "withdrawn"`, `rejectedBy: "requester"` |
| `rejected` (decline) | — | manager or finance declines their form (an approver who declines rejects) | `status: "rejected"`, `rejectedBy`, `managerDecision`/`financeDecision: "declined"` |
| `rejected` (decline) | — | purchaser declines the order form (did not order) | `status: "notOrdered"`, `rejectedBy: "purchaser"` |

## Loops

1. Manager sends back → Requester edits → Manager (person-driven, unbounded).
2. Request asked again while `item` or `reason` is blank.
3. Manager asked again when sending back with a blank question.
4. Order asked again while the order number is blank.

## People

| Person | Asking state | Note |
| --- | --- | --- |
| requester | `Request` (role `requester`) | |
| manager | `Approval/Manager` (role `manager`) | "their manager": addressed by role |
| finance team | `Approval/Finance` (role `finance`) | |
| whoever orders | `Order` (role `purchaser`) | the source gives the step to no one: role named after the act |

## Outside resources

- The ordering system / supplier: outside the run. The purchaser orders there and reports the order number through the `order` form (patterns.md: a person who acts in an outside system and reports back). No fake.

## Goals (root outcome: "The request is ordered with its order number recorded, or rejected, and says by whom")

- The request names an item, a reason and an amount in euros → `Request`.
- The manager approved, rejected or asked a question → `Approval/Manager`.
- A question is answered by an edited request → `Request` (re-visit, pre-filled, question as message).
- Above 1000 euros finance also approved or rejected → `Approval/Amount`, `Approval/Finance`.
- An approved request leaves `Approval` on one event → `Approval/Approved`.
- An approved request has an order number → `Order`.
- A withdrawn request ends as not ordered, saying so → `Withdrawn`.

`Approval`'s outcome ("approved by everyone the amount needs, rejected, or sent back with a question"): Manager (approve/reject/sendBack), Amount (who else), Finance (approve/reject), Approved (single exit).
