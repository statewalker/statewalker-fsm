# MAPPING

The source is "Purchase requests". The one process is `PurchaseRequest`; states are written `Process/State`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | `PurchaseRequest/PurchaseRequest` | the process itself; the requester starts it |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillRequest` | a person's step |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ReviewRequest` | a person's step (a choice; sending back carries the question) |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | a person's step |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `PurchaseRequest/CheckAmount` | a decision from data (`financeThresholdEur`, default 1000) |
| "Finance can approve or reject; they do not send requests back." | `PurchaseRequest/ReviewFinance` | a person's step (no `sentBack` event) |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/OrderRequest` | a person's step (the requester, an assumption) |
| (engine) "when anyone rejects it": one exit for every refusal | `PurchaseRequest/CloseRejected` | code |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the requester fills in the request | `filled` to `ReviewRequest` |
| "The manager approves it" | `approved` to `CheckAmount` |
| "rejects it" (manager) | `rejected` to `CloseRejected`; path `manager-rejects` |
| "sends it back ... with a question" | `sentBack` to `AnswerQuestion`, the question kept in `managerQuestion` |
| (engine) a send-back without a question | `questionMissing`: `ReviewRequest` is asked again; path `question-missing` |
| "answers the question by editing the request" | `answered` back to `ReviewRequest` |
| "above 1000 euros" | `financeRequired` to `ReviewFinance` |
| otherwise (1000 euros or less) | `financeNotRequired` to `OrderRequest`; path `ordered-at-threshold` |
| finance approves | `approved` to `OrderRequest` |
| finance rejects | `rejected` to `CloseRejected`; path `finance-rejects` |
| the order number is recorded | `ordered` to the end `ordered` |
| (engine) a person declines a form (`declined` in `FillRequest`, `ReviewRequest`, `AnswerQuestion`, `ReviewFinance`, `OrderRequest`) | to `CloseRejected`, then the end `rejected` |
| end `ordered`: "A request ends when it is ordered" | every route in has the manager's approval, finance's approval when the amount is above the threshold, and a non-blank order number |
| end `rejected`: "or when anyone rejects it" | every route in is a refusal or a declined form, named in `rejection`; no order number; all pass through `CloseRejected` (`rejected`) |
| loop `ReviewRequest` to `AnswerQuestion` and back | no bound (the source states none); the manager or requester can leave by rejecting or declining |
| loop `questionMissing` on `ReviewRequest` | no bound; the manager can answer with a question, decide otherwise or decline |
| outside resources | none; placing the order happens outside the run, which only records its number |
| conflicts in the source | none found |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run: `PurchaseRequest`) | `FillRequest`, `AnswerQuestion`, `OrderRequest` | `filled`, `declined` (`FillRequest`), `answered`, `declined` (`AnswerQuestion`), `ordered`, `declined` (`OrderRequest`) |
| manager, out of run | `ReviewRequest` | `approved` (`ReviewRequest`), `sentBack`, `rejected` (`ReviewRequest`), `declined` (`ReviewRequest`) |
| finance team, out of run | `ReviewFinance` | `approved` (`ReviewFinance`), `rejected` (`ReviewFinance`), `declined` (`ReviewFinance`) |
| (check, decision, clock) | `ReviewRequest`, `CheckAmount`, `CloseRejected` | `questionMissing`, `financeRequired`, `financeNotRequired`, `rejected` (`CloseRejected`) |

## Goals

- `PurchaseRequest`, end `ordered`: `orderNumber` holds the number of the placed order, produced by `OrderRequest`.
- `PurchaseRequest`, end `rejected`: `rejection` names who turned the request down, produced by the refusing or declining step (`FillRequest`, `ReviewRequest`, `AnswerQuestion`, `ReviewFinance`, `OrderRequest`) and closed by `CloseRejected`.
