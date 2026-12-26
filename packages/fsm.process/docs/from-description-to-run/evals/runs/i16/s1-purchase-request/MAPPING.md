# MAPPING: Purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`, flat chart (no agent, no child, no wait, no outside system).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (root) | the process; "anyone on the team" is the role `requester` |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Request` | a person's step (form `request`: `item`, `reason`, `amount` in euros), re-asked until item and reason are not blank |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Manager` | a person's choice with text (form `review`: `decision` approve / reject / sendBack, `question`) |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Request` (again, pre-filled, the question as its message), then `Manager` | the send-back loop: `Manager` `sendBack` → `Request` `submitted` → `Manager` |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Amount`, then `Finance` | a decision from data (`aboveLimit` when `amount > 1000`, `withinLimit` otherwise), then a person's approval on that branch only |
| "Finance can approve or reject; they do not send requests back." | `Finance` | an `approval` form (`finance`): approve / reject only, no send-back event |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step (form `order`: `orderNumber`), role `purchaser` (assumed), re-asked until the number is not blank |

## Sentences moved or left out

| sentence | where / why |
| --- | --- |
| "after the manager does" | orders `Finance` after `Manager` approve and `Amount`; finance is never asked before the manager approved |
| "When the amount is above 1000 euros" | the threshold is the start parameter `financeLimitEur` (default 1000), read by `Amount` and shown by `Finance` |
| "how much it costs (in euros)" | the `amount` field is a number in euros (schema `minimum: 0`); no currency field |
| "Once approved" | approved = manager approved and (amount ≤ 1000 or finance approved); both routes reach `Order` |
| "whoever orders" | the role `purchaser` (assumed: the source names no one), recorded in `RESULT.md` |
| what happens after ordering (delivery, payment) | `out of scope`: the source ends the request when it is ordered |

## Required contents

| item | carried by |
| --- | --- |
| what they want to buy | `request.item` (form `request`), shown to `Manager`, `Finance`, `Order` in their messages |
| why | `request.reason`, shown to `Manager` and `Finance` |
| how much it costs (euros) | `request.amount`, read by `Amount`, shown to `Manager`, `Finance`, `Order` |
| the manager's question | `question` variable and the `facts.reason` of `sendBack`, shown as the message of the re-opened `request` form |
| the order number | `orderNumber` variable, written by `Order` |

## Done when, otherwise, ends, loops

| row | route |
| --- | --- |
| the request is filled in: item and reason not blank (done when, `Request` trigger) | `submitted` → `Manager` |
| otherwise: item or reason blank (spaces) | `unusable` back to `Request` with a note (loop, unbounded: the requester may decline) |
| the manager approves | `approve` → `Amount` |
| the manager rejects | `rejected` end (`status: "rejected"`, `managerDecision: "reject"`) |
| the manager sends it back with a question | `sendBack` → `Request` with the question as reason (loop, unbounded: the source names no limit) |
| a send-back without a question (blank) | still `sendBack`; the reason becomes "Say what to change." (the requester can still edit) |
| the amount is above 1000 | `aboveLimit` → `Finance` |
| otherwise (≤ 1000, exactly 1000 included) | `withinLimit` → `Order` |
| finance approves | `approve` → `Order` |
| finance rejects | `rejected` end (`status: "rejected"`, `financeDecision: "reject"`) |
| the order number is recorded (done when, `Order` trigger: not blank) | `ordered` end |
| otherwise: order number blank | `unusable` back to `Order` with a note (loop, unbounded) |
| the requester declines the form | `rejected` end with `status: "withdrawn"` (the source's only non-success end; people.md "Declines") |
| the manager or finance declines its form | `rejected` end with `status: "declined"` (an approver declining rejects) |
| the purchaser declines the order form | `rejected` end with `status: "withdrawn"` (the source's only non-success end) |
| end `ordered` | every route in: the request was filled in, the manager approved, finance approved when above 1000, and `orderNumber` holds the number |
| end `rejected` | every route in: the manager or finance rejected (or declined), or the requester or purchaser declined; `status` says which |

Loops: `Request` ↔ `Manager` (send back), `Request` → `Request` (`unusable`), `Order` → `Order` (`unusable`). No outside resource: ordering is done by a person outside the run and reported back on a form (people.md).

Two sentences on one case: "Once approved, the request is ordered" and "the finance team must also approve it after the manager does": the manager's approval of a request above 1000 is not yet "approved"; the more specific (finance must also approve) wins: `Amount` routes it to `Finance`. Path `large-ordered` / `finance-rejects` check it.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester | `Request` | `submitted`, `unusable`, `rejected` (its decline, `status: "withdrawn"`) |
| manager | `Manager` | `approve`, `rejected`, `sendBack` |
| finance | `Finance` | `approve`, `rejected` |
| purchaser (assumed) | `Order` | `ordered`, `unusable`, `rejected` (its decline, `status: "withdrawn"`) |
| (decision) | `Amount` | `aboveLimit`, `withinLimit` |

Root `PurchaseRequest`: roles requester, manager, finance, purchaser.

## Goals

- Root outcome "the request is ordered and `orderNumber` holds its number": `Order` (purchaser records it), reached only after `Manager` approve and, above 1000, `Finance` approve (`Amount`).
- Root outcome "or the manager or finance rejected it (or declined), or the requester or the purchaser withdrew; `status` says which": `Manager`, `Finance` (rejected / declined), `Request`, `Order` (withdrawn).
- Action "answers the question by editing the request": `Request` (requester), pre-filled with the last request, the question as message.
- Action "records the order number": `Order` (purchaser).
