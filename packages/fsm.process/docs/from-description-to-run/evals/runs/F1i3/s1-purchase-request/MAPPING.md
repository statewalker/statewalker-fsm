# Mapping: `source.md` to the `PurchaseRequest` chart

Process `PurchaseRequest` (`PurchaseRequest/PurchaseRequest`). States are written `Process/State`.

## Stages, decisions, people, waits

| source words | state | kind |
|---|---|---|
| "Anyone on the team can ask to buy something for work." / "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `PurchaseRequest/FillRequest` | person step (requester, waits with no time limit); events `submitted`, `declined` |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `PurchaseRequest/ReviewRequest` | person decision (manager, waits with no time limit); events `approved`, `rejected`, `sentBack`, `declined` |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `PurchaseRequest/AnswerQuestion` | person step (requester, waits with no time limit); events `resubmitted`, `declined` |
| "When the amount is above 1000 euros" | `PurchaseRequest/RouteByAmount` | automatic decision; events `financeRequired`, `financeSkipped` |
| "the finance team must also approve it after the manager does. Finance can approve or reject; they do not send requests back." | `PurchaseRequest/FinanceApproval` | person approval (finance team, waits with no time limit); events `approved`, `rejected`, `declined` |
| "Once approved, the request is ordered: whoever orders records the order number." | `PurchaseRequest/PlaceOrder` | person step (purchasing team, waits with no time limit); events `ordered`, `declined` |

The source has no parallel group: every step runs one after another.

## Ends

| source words | where | what holds there |
|---|---|---|
| "A request ends when it is ordered" | `PlaceOrder` on `ordered` | The manager approved, finance approved too when the amount is above 1000 euros, and `orderNumber` is recorded. |
| "or when anyone rejects it." | `ReviewRequest` on `rejected`, `FinanceApproval` on `rejected` | The manager or the finance team rejected the request; no `orderNumber` exists. |

## Loops

| source words | loop | kind |
|---|---|---|
| "sends it back to the requester with a question ... and then it goes back to the manager" | `ReviewRequest` `sentBack` to `AnswerQuestion`, `resubmitted` back to `ReviewRequest` | send-back loop, no limit |
| (not in the source) | `declined` in `FillRequest`, `ReviewRequest`, `AnswerQuestion`, `FinanceApproval`, `PlaceOrder` returns to the same state | a declined form is asked again |
| (not in the source) | an answer that fails a form's rule (blank text, or send back without a question) | the same form is asked again |

## Sentences left out

| sentence | why |
|---|---|
| "# Purchase requests" | A title; it names the process and states no step. |

## Cast

| role | states | sends |
|---|---|---|
| requester | `FillRequest`, `AnswerQuestion` | `submitted`, `resubmitted`, `declined` (`FillRequest`, `AnswerQuestion`) |
| manager | `ReviewRequest` | `approved` (`ReviewRequest`), `rejected` (`ReviewRequest`), `sentBack`, `declined` (`ReviewRequest`) |
| finance team | `FinanceApproval` | `approved` (`FinanceApproval`), `rejected` (`FinanceApproval`), `declined` (`FinanceApproval`) |
| purchasing team | `PlaceOrder` | `ordered`, `declined` (`PlaceOrder`) |
| (decision) | `RouteByAmount` | `financeRequired`, `financeSkipped` |

## Goals

- The request says what to buy, why and its cost in euros: produced by `FillRequest` (and edited by `AnswerQuestion`); holds at `ordered` and `rejected`.
- The manager approved the request: produced by `ReviewRequest` on `approved`; holds at `ordered`.
- Above 1000 euros, finance approved too: routed by `RouteByAmount`, produced by `FinanceApproval` on `approved`; holds at `ordered`.
- `orderNumber` is recorded: produced by `PlaceOrder`; holds at `ordered`.
- The manager or finance rejected the request and no `orderNumber` exists: produced by `ReviewRequest` or `FinanceApproval` on `rejected`; holds at `rejected`.
