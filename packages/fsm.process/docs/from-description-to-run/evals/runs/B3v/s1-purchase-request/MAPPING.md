# MAPPING

One process, `PurchaseRequest`. Quoted text is the source's.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | the run's start, by the requester | who starts the run; no check of who asks, since anyone may |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `FillIn` | a person's step: a form with what, why, amount, asked again while what or why is only spaces |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a person's choice with text; a send-back without a question is asked again |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `EditRequest` | a person's step: the question shown, the form pre-filled with the request; back to `ManagerReview` |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount` | a decision from data: `request.amount` against `financeLimitEur` (default 1000), after the manager's approval |
| "the finance team must also approve it", "Finance can approve or reject; they do not send requests back." | `FinanceReview` | a person's approval with two answers, no send-back |
| "Once approved, the request is ordered: whoever orders records the order number." | `Order` | a person's step: orders outside the run and records the number, asked again while it is only spaces |
| "A request ends when it is ordered or when anyone rejects it." | the root's ends `ordered`, `rejected` | ends |

Nothing in the source is out of scope or moved, and no two sentences decide one case differently.

## Required contents of the request

| item | carried by | checked by |
| --- | --- | --- |
| "what they want to buy" | `request.what` | the form's schema (required), the rules of `submitted` and `resubmitted` (not blank) |
| "why" | `request.why` | the same |
| "how much it costs (in euros)" | `request.amount`, a number, cents allowed | the form's schema (required, a number, not negative) |
| the "question" | `question`, shown to the requester in `EditRequest`, and to the manager in the next `ManagerReview` | the rule of `sentBack` (not blank) |
| "the order number" | `orderNumber` | the rule of `ordered` (not blank) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the amount is 1000 euros or less (the "otherwise" of "above 1000 euros") | `CheckAmount` `withinLimit` to `Order`; exactly the limit is not above it |
| the amount is above the limit | `CheckAmount` `aboveLimit` to `FinanceReview` |
| the requester changes the amount while editing | `EditRequest` `resubmitted` to `ManagerReview`; `CheckAmount` comes after the approval, so it reads the edited amount; path `sendback-raises-amount`, its `route` and `vars` |
| an answer no rule takes (blank text, a send-back without a question) | (engine) `reask`: the same form again with what is missing; loop, unbounded, since the person may decline |
| the manager sends the request back | `ManagerReview` `sentBack` to `EditRequest`; loop, unbounded: the source gives no bound, and each round needs both the manager and the requester; path `sendback-raises-amount`, its `visits` and `forms` |
| the requester resubmits without a change | `resubmitted` all the same: the manager judges the answer |
| the manager rejects the request, or declines the form | `ManagerReview` `rejected` to the end `rejected`, `status` `declined` |
| finance rejects the request, or declines the form | `FinanceReview` `rejected` to the end `rejected`, `status` `declined` |
| the requester declines a form | `FillIn`, `EditRequest`: `rejected` to the end `rejected`, `status` `withdrawn` (assumed: the source names no other end without an order) |
| the orderer declines the form | `Order` `rejected` to the end `rejected`, `status` `cancelled` (assumed, for the same reason) |
| end `ordered`: "when it is ordered" | only from `Order`, after the manager's `approved` and, above the limit, finance's; `orderNumber` is recorded |
| end `rejected`: "when anyone rejects it" | from `FillIn`, `ManagerReview`, `EditRequest`, `FinanceReview`, `Order`; `status` says why and no `orderNumber` exists |

Outside resources: none that the run touches. The order is placed by a person, who records its number, so there is no fake.

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `FillIn`, `EditRequest` | `submitted`, `resubmitted`, `rejected` (`FillIn`), `rejected` (`EditRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `sentBack`, `rejected` (`ManagerReview`) |
| finance team | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`) |
| orderer (assumed name for "whoever orders") | `Order` | `ordered`, `rejected` (`Order`) |
| (decision) | `CheckAmount` | `aboveLimit`, `withinLimit` |

## Goals

- `PurchaseRequest`'s outcome "the request is ordered, orderNumber holding the number of the order" (`ordered`): `Order` records it, from the `request` of `FillIn` and `EditRequest`, approved in `ManagerReview` and, when `CheckAmount` finds it above the limit, in `FinanceReview`.
- "or it is rejected, status holding why" (`rejected`): `ManagerReview` and `FinanceReview` (`declined`), `FillIn` and `EditRequest` (`withdrawn`), `Order` (`cancelled`).
- Actions the source assigns: "fills in" and "editing the request": `FillIn`, `EditRequest`, the requester; "reviews": `ManagerReview`, the manager; "must also approve": `FinanceReview`, the finance team; "records the order number": `Order`, the orderer.
