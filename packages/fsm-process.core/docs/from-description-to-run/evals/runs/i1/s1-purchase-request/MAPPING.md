# MAPPING — Purchase requests → `PurchaseRequest`

One process, `PurchaseRequest`, no children (nothing is done per item or in parallel).

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "Anyone on the team can ask to buy something for work." | (process start, `["", "*", "Fill"]`) | — |
| 1 | "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `Fill` | a person's step (form `request`: item, reason, amount) |
| 2 | "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a decision by a person (form `review`: decision approve/reject/sendBack + question) |
| 3 | "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `Revise` → `ManagerReview` | a person's step (form `revision`), loop |
| 4a | "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount` | a decision from data (amount > 1000) |
| 4b | "Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's approval (form `finance`, approve/reject) |
| 5 | "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step (form `order`: orderNumber) |
| 6 | "A request ends when it is ordered or when anyone rejects it." | exits of the root | ends |

## Ends

| End | Event leaving the root | From |
| --- | --- | --- |
| ordered | `ordered` | `Order` |
| rejected by the manager | `reject` | `ManagerReview` |
| rejected by finance | `reject` | `FinanceReview` |

## Loops

| Loop | Transitions | Exit |
| --- | --- | --- |
| sent back with a question | `ManagerReview --sendBack--> Revise --revised--> ManagerReview` | the manager's choice (approve or reject) |

## Decisions not in the source (ambiguities)

- "above 1000 euros": strictly greater; exactly 1000 goes straight to ordering.
- The manager's question travels as the loop's `facts.reason` and is also kept in the variable `question`; the requester's answer is kept in `answer`.
- Finance reviews only after the manager approved; the amount is checked after the manager's approval (the request may change during send-back loops).
- "whoever orders": no role named; the `order` form is addressed to the role `buyer`.
- No limit on send-back rounds: the source names none; the manager's approve/reject is the loop's exit.
- No deadlines or withdrawal by the requester: the source names none.

## Goals (step 3)

The only composite is the root `PurchaseRequest`, outcome: "The request is ordered with an order number, or rejected by the manager or finance."

| Fact of the outcome | Produced by |
| --- | --- |
| a request exists (item, reason, amount) | `Fill` (variable `request`), updated by `Revise` |
| the manager decided | `ManagerReview` (variable `managerDecision`) |
| over-limit requests are approved by finance | `CheckAmount` (variable `route`) + `FinanceReview` (variable `financeDecision`) |
| ordered with an order number | `Order` (variable `orderNumber`) |
| rejected | `ManagerReview` / `FinanceReview` event `reject` |

| Child | Outcome fact it serves |
| --- | --- |
| `Fill` | a request exists |
| `ManagerReview` | the manager decided / rejected |
| `Revise` | the request answers the manager's question (feeds the manager's decision) |
| `CheckAmount` | over-limit requests reach finance |
| `FinanceReview` | finance approved / rejected |
| `Order` | ordered with an order number |
