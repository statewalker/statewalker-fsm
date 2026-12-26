# MAPPING

One process, `PurchaseRequest`, carries the whole source.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/FillIn` | the start: a run begins with the requester's form |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillIn` | a person's step |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ManagerReview` | a person's choice with text |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step, pre-filled with the request |
| "When the amount is above 1000 euros" | `PurchaseRequest/CheckAmount` | a decision from data (`request`, `financeThreshold`) |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `PurchaseRequest/FinanceReview` | a person's approval |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/Order` | a person's step |
| (engine) one exit for every rejection, serving "or when anyone rejects it" | `PurchaseRequest/Rejected` | a check: `rejectedBy` names a role |

## Otherwise

| source | route |
| --- | --- |
| "rejects it" (manager) | `ManagerReview` `rejected` to `Rejected`; path `manager-rejects` `route` |
| "sends it back to the requester with a question" | `ManagerReview` `sendBack` to `AnswerQuestion`, `managerQuestion` shown on the form; path `sendback-once` `route` `forms` |
| (engine) the manager sends back and writes no question | `ManagerReview` `sendBack`, with a fixed text as `managerQuestion`; no path takes it |
| "above 1000 euros" | `CheckAmount` `aboveLimit` to `FinanceReview`; path `finance-approves` `route` (amount 1001) |
| (engine) otherwise, 1000 euros or less | `CheckAmount` `withinLimit` to `Order`; path `within-limit` `route` (amount 1000) |
| "Finance can approve or reject" | `FinanceReview` `approved` to `Order`, `rejected` to `Rejected`; path `finance-rejects` `route` |
| "they do not send requests back" | `FinanceReview` has no `sendBack` event |
| (engine) the requester declines the first form | `FillIn` `declined` to `Rejected`; path `requester-declines` `route` |
| (engine) the requester declines to edit | `AnswerQuestion` `declined` to `Rejected`; path `answer-declined` `route` |
| (engine) the manager declines the form | `ManagerReview` `declined` to `Rejected`; path `manager-declines` `route` |
| (engine) the finance team declines the form | `FinanceReview` `declined` to `Rejected`; path `finance-declines` `route` |
| (engine) the orderer declines the form | `Order` `declined` to `Rejected`; path `orderer-declines` `route` |

## Done when

The source writes no "done when" line; these are the facts its sentences require.

| fact | checking state |
| --- | --- |
| the request states what, why and how much | the form's schema at `FillIn` and `AnswerQuestion` (`filledIn`, `edited`) |
| a request sent back carries a question | `ManagerReview` sets `managerQuestion` |
| "records the order number" | the form's schema at `Order` (`ordered`); a number of spaces only passes it |

## Ends

| end | what the source requires, on every route in |
| --- | --- |
| `ordered` | "A request ends when it is ordered": `orderNumber` is recorded. One route in, from `Order`, reached only after the manager's `approved` and, above the limit, the finance team's `approved` |
| `rejected` | "or when anyone rejects it": `rejectedBy` names the role. Every route passes `Rejected`: from `FillIn` and `AnswerQuestion` (requester), `ManagerReview` (manager), `FinanceReview` (finance team), `Order` (orderer) |

## Loops

| loop | bound |
| --- | --- |
| `ManagerReview` `sendBack` to `AnswerQuestion`, `edited` back to `ManagerReview` | unbounded, as the source sets no limit: either person can stop it by rejecting or declining; paths `sendback-twice`, `same-question` (two rounds each) |

## Moved, left out, outside, conflicts

| item | treatment |
| --- | --- |
| "1000 euros" | moved to the parameter `financeThreshold`, default 1000; path `custom-limit` `params` |
| "Anyone on the team", "Their manager" | out of scope: the chart addresses roles; who holds a role, and that the manager is the requester's own, is set where the process runs |
| "in euros" | the form's label; no currency conversion |
| "the request is ordered" | the orderer places the order outside the process; the chart only records its number |
| outside resources | none in the source, so no fake |
| conflicts | none found in the source |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillIn`, `AnswerQuestion` | `filledIn`, `edited`, `declined` |
| manager | `ManagerReview` | `approved`, `sendBack`, `rejected`, `declined` |
| finance team | `FinanceReview` | `approved`, `rejected`, `declined` |
| orderer | `Order` | `ordered`, `declined` |
| (check, decision, clock) | `CheckAmount`, `Rejected` | `aboveLimit`, `withinLimit`, `rejected` (`Rejected`) |

No handler or join sends an event, and no role is out of run.

## Goals

- `PurchaseRequest`'s outcome "the request is ordered and orderNumber holds its order number" (`ordered`): `Order`, with the approvals from `ManagerReview` and, above the limit found by `CheckAmount`, `FinanceReview`; the request itself from `FillIn`, edited in `AnswerQuestion`.
- `PurchaseRequest`'s outcome "it is rejected and rejectedBy names the role that rejected or declined it" (`rejected`): `rejectedBy` is set by `FillIn`, `AnswerQuestion`, `ManagerReview`, `FinanceReview` or `Order`, and `Rejected` checks it.
- The loop `ManagerReview` / `AnswerQuestion` produces no end of its own: it leaves by the manager's `approved` or `rejected`, or by a declined form.
- No state runs an agent or has a deadline, so the chart has no `failed`, `checkFailed`, `timedOut` or `expired` end.
