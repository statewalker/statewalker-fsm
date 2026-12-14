# MAPPING — Purchase requests → `Purchase`

One process, `Purchase` (no children: nothing happens per item or in parallel).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Purchase/Request` | a person's step (form `details`: item, reason, amountEur) |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Purchase/Approval/Manager` | a person's decision (form `decide`: decision enum approve / reject / sendBack + question) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Manager --sendBack--> Request` (re-visit of `Request`, the question shown in the form message) then `Request --submitted--> Approval` | a loop |
| 4a | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Purchase/Approval/Route` | a decision from data (`amountEur > 1000` → `large`, else `small`) |
| 4b | "Finance can approve or reject; they do not send requests back." | `Purchase/Approval/Finance` | a person's decision (form `finance`, kind `approval`) |
| (engine) | serves 2 and 4: "Once approved, …" — both the small path (manager only) and the large path (manager + finance) reach one outcome | `Purchase/Approval/Approved` | pass-through leaf sending `approved` |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Purchase/Order` | a person's step (form `order`: orderNumber) |
| — | "A request ends when it is ordered or when anyone rejects it." | ends of `Purchase` | — |

## Ends

| End event of `Purchase` | When |
| --- | --- |
| `ordered` | the order number was recorded (`Order`) |
| `rejected` | the manager rejected (`Manager`), or finance rejected (`Finance`) |
| `cancelled` | any form declined (requester, manager, finance, orderer). Not in the source: a declined form is an end per patterns.md. |

## Loops

| Loop | Edge | Bound |
| --- | --- | --- |
| Send back with a question | `Manager --sendBack--> Request --submitted--> Approval(Manager)` | none: a person drives it (the source sets no limit) |

## Outside resources

None. The source assumes no repository, tracker or API. "Ordering" itself happens outside the process; the process only records the order number a person enters (`orderNumber` output). Who the manager / finance team / orderer are is an `addressee` role on each form (`manager`, `finance`, `purchasing`), not a parameter.

## Goals

`Purchase` outcome: "The request is either ordered with its order number recorded, or rejected (or cancelled)."
- fact "the request names item, reason and amount" ← `Request`
- fact "the manager approved, and finance approved when amount > 1000 €" ← `Approval` (its children below)
- fact "the order number is recorded" ← `Order`
- fact "or it is rejected" ← `Approval` (`Manager` or `Finance` sends `rejected`)

`Approval` outcome: "The request is approved by every approver its amount needs, sent back with a question, or rejected."
- "the manager decided" ← `Manager`
- "the amount picks whether finance must approve" ← `Route`
- "finance approved or rejected (amount > 1000 €)" ← `Finance`
- "one `approved` exit for both paths" ← `Approved`

Every child serves a fact; every fact has a child.
