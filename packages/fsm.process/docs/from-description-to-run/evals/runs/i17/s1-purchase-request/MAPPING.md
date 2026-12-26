# MAPPING: purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One root process `PurchaseRequest`, a composite `Approval` for every approval the amount needs.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (root), requester is whoever starts it | out of run: the one starting it; no start parameter needed |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step (form: item, reason, amountEur), re-asked until item and reason are not blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Approval/ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `ManagerReview` `sendBack` → `Approval` exit → `Request` (pre-filled, the question as reason) → `Approval` | loop, person-driven, unbounded |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Approval/Amount`, `Approval/Finance` | a decision from data (amountEur > 1000), a person's approval |
| "Finance can approve or reject; they do not send requests back." | `Finance` events `approve`, `rejected` only | no send-back event on `Finance` |
| (engine) one exit for every approval the amount needs | `Approval/Approved` | pass-through |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step (form: orderNumber), re-asked until not blank |
| "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | ends |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| item or reason of spaces only | `Request` `unusable` back to `Request` with a note (loop, unbounded: the requester may decline); path `blank-then-declined`, its `visits` |
| an order number of spaces only | `Order` `unusable` back to `Order` with a note (loop, unbounded); path `large-ordered`, its `visits` |
| the manager sends back with a question | `sendBack` to `Request`, the question as reason, then back to `ManagerReview` (loop); path `sendback-twice-finance-rejects`, its `visits` |
| a send-back without a question | `sendBack` still, the reason "Say what to change." (the trigger fills it) |
| the manager rejects | `rejected` end, `status` `managerRejected`; path `manager-rejects`, its `vars` |
| finance rejects | `rejected` end, `status` `financeRejected`; path `sendback-twice-finance-rejects`, its `vars` |
| the manager or finance declines the form | `rejected` end, `status` `declined` (an approver declining rejects); path `blank-then-declined` (manager); finance shares the end |
| the requester declines the form | `rejected` end, `status` `withdrawn` (source's non-success end; nobody rejected); path `requester-withdraws`, its `vars` |
| the orderer declines the form | `rejected` end, `status` `cancelled` (non-success end, a step after an approval); path `orderer-declines`, its `vars` |
| amount exactly 1000 | not "above 1000": no finance; path `exactly-1000`, its `vars` |
| amount edited across a send-back | `Amount` reads the edited amount on the next round |
| `ordered` end | requires the order number: `orderNumber` set; paths `small-ordered`, `large-ordered`, `exactly-1000` |
| `rejected` end | requires who ended it: `status` set on every route in |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester | `Request` | `submitted`, `unusable`, `rejected` (a decline) |
| manager | `ManagerReview` | `approve`, `rejected`, `sendBack` |
| finance | `Finance` | `approve`, `rejected` |
| orderer (assumed: "whoever orders") | `Order` | `ordered`, `unusable`, `rejected` (a decline) |
| (decision, check) | `Amount`, `Approved` | `above`, `atMost`, `approved` |

## Goals

- `PurchaseRequest`'s outcome "orderNumber holds the order number": `Order`; "every approval the amount needs was given": `Approval`; "status names who ended it": `Request` (withdrawn), `ManagerReview` (managerRejected, declined), `Finance` (financeRejected, declined), `Order` (cancelled).
- `Approval`'s outcome: `ManagerReview` (manager's approval, send-back, reject), `Amount` (whether finance is needed), `Finance` (finance's approval), `Approved` (the single exit).
- "whoever orders records the order number": `Order`, role orderer.
- "who answers the question by editing the request": `Request`, role requester, the form pre-filled with the request and showing the question.
