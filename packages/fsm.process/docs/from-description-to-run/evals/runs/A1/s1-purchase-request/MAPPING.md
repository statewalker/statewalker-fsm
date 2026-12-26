# MAPPING: purchase requests

Source: `evals/scenarios/s1-purchase-request/source.md`. One process, `PurchaseRequest`; every state is a leaf of the root, since all of them share the root's cells (the request).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest` (root) | who starts the run: the requester; no check of who they are |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Submit` | a person's form: `item`, `why`, `amount`, all required |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `Review` | a person's choice of three; `sentBack` needs the question's text |
| "A request sent back goes to the requester again, who answers the question by editing the request" | `Answer` | a person's form, showing the question, pre-filled with the request; its rule checks that something was edited |
| "and then it goes back to the manager" | `Answer` → `Review` (`answered`) | loop through a person |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `Route` | (engine) a decision from data, `amount` against `financeThreshold` (1000): `aboveThreshold`, `withinThreshold` |
| "the finance team must also approve it … Finance can approve or reject" | `FinanceReview` | a person's approval |
| "they do not send requests back" | `FinanceReview` | no send-back transition; the form offers approve and reject only |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person acts outside and records `orderNumber` |
| "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | the two ends |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | `item`: `Submit`, edited in `Answer`; shown in `Review`, `FinanceReview`, `Order` |
| "why" | `why`: the same |
| "how much it costs (in euros)" | `amount`: the same; read by `Route` |
| "a question" | `question`: `Review` sets it, `Answer` shows it; the next `Review` shows it beside the edited request |
| "the order number" | `orderNumber`: `Order` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| an answer of spaces only (item, why, question, order number) | the engine asks again (`reask`), with the rule's message |
| the edit changes nothing | `reask` in `Answer`: the source has the question answered "by editing the request" |
| amount of exactly 1000, or below | `withinThreshold`: "above 1000" is strict; no finance review |
| the amount is edited in `Answer` | `Route` runs after the manager's approval, so it reads the last amount |
| end `ordered` | the last manager's review approved, finance too when the amount is above the threshold, the order number recorded |
| end `rejected` | the manager or finance rejected, or a form was declined (below); `status` names the cause |
| the requester declines `Submit` or `Answer` | `rejected`, `status` "withdrawn by the requester" (the source's one non-success end) |
| the manager declines `Review`, finance declines `FinanceReview` | `rejected`, as a rejection (an approver declining rejects) |
| the orderer declines `Order` | `rejected`, `status` "not ordered" |
| loop `Review` → `Answer` → `Review` | unbounded: the source gives no bound; every round is a person's act, and either person can end it |

No two sentences of the source decide one case differently. No outside resource: the order is placed by a person, outside the run, and recorded in the form.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `Submit`, `Answer` | `submitted`, `answered`, `rejected` (`Submit`, `Answer`) |
| manager | `Review` | `approved` (`Review`), `sentBack`, `rejected` (`Review`) |
| finance | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed: "whoever orders") | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `Route` | `aboveThreshold`, `withinThreshold` |

## Goals

- `PurchaseRequest`'s outcome:
  - "the request is approved by the manager" (`ordered`): `Review`.
  - "also by finance when its amount is above the finance threshold" (`ordered`): `Route` (which requests), `FinanceReview` (the approval).
  - "ordered, with its order number recorded" (`ordered`): `Order`.
  - "or rejected" (`rejected`): `Submit`, `Review`, `Answer`, `FinanceReview`, `Order`.
  - "status says how it ended" (`ordered`, `rejected`): the state that sends the end.
- What is reviewed and ordered (`item`, `why`, `amount`): `Submit`, `Answer`.
- Actions the source assigns: fills in (`Submit`, requester); reviews (`Review`, manager); answers by editing (`Answer`, requester); also approves (`FinanceReview`, finance); orders and records the number (`Order`, orderer).
