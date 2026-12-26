# MAPPING: purchase requests

One process, `PurchaseRequest`: one request per run. Every step is a person's, plus one decision on the amount. No agent, so no prompts and no stand-ins; no outside system, so no fixtures.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Anyone on the team can ask to buy something for work." | role `requester`, which starts the run | not a step: it says who may start |
| "The requester fills in what they want to buy, why, and how much it costs (in euros)." | `SubmitRequest` | a person's step: a form with `item`, `reason`, `amount` |
| "Their manager reviews the request. The manager approves it, rejects it, or sends it back to the requester with a question." | `ManagerReview` | a person's choice with text: the question is needed to send back |
| "A request sent back goes to the requester again, who answers the question by editing the request, and then it goes back to the manager." | `ReviseRequest` | a person's step: the form shows the question and is filled with the present request |
| "When the amount is above 1000 euros, the finance team must also approve it after the manager does." | `CheckAmount`, `FinanceReview` | a decision from data, then a person's choice |
| "Finance can approve or reject; they do not send requests back." | `FinanceReview` | its form offers only the two decisions |
| "Once approved, the request is ordered: whoever orders records the order number." | `PlaceOrder` | a person's step: order outside the process, then record `orderNumber` |
| "A request ends when it is ordered or when anyone rejects it." | ends `ordered`, `rejected` | ends |

## Required contents

| item | carried by |
| --- | --- |
| "what they want to buy" | field `item` of `SubmitRequest` and `ReviseRequest` |
| "why" | field `reason` of the same forms |
| "how much it costs (in euros)" | field `amount` of the same forms, a number above 0 |
| "with a question" | field `question` of `ManagerReview`, shown by `ReviseRequest` |
| "the order number" | field `orderNumber` of `PlaceOrder` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "above 1000 euros", otherwise | `CheckAmount`: above 1000 `aboveLimit` to `FinanceReview`; 1000 or less `withinLimit` to `PlaceOrder`. It reads the amount the manager has just approved, an edited one too |
| "Once approved, the request is ordered" and "the finance team must also approve it" | both decide an approved request above 1000 euros; the more specific wins: it is ordered only once finance approved it too |
| "goes back to the manager" | loop `ManagerReview` `sentBack` to `ReviseRequest` `resubmitted` to `ManagerReview`; the source gives no bound, the manager ends it by approving or rejecting |
| "anyone rejects it" | the manager and finance, the two the source gives a rejection; the requester and the buyer have none |
| end `ordered` | the manager approved, finance too above 1000 euros, `orderNumber` recorded |
| end `rejected` | the manager or finance rejected; no order was placed |
| (engine) the requester closes the first form | end `notSubmitted`: no request was made (the owner's answer q2, an assumption) |
| (engine) the requester closes the form of a request sent back | `dismissed`, asked again with the same question and values (q2) |
| (engine) the manager or finance closes the form | `dismissed`, asked again: closing decides nothing (assumed) |
| (engine) the buyer closes the form | `dismissed`, asked again until an order number is recorded (q3) |
| (engine) text of spaces only, a send-back without a question | the form is asked again, saying what is missing |

## Cast

| role | states | sends |
| --- | --- | --- |
| requester (starts the run) | `SubmitRequest`, `ReviseRequest` | `submitted`, `notSubmitted`, `resubmitted`, `dismissed` (`ReviseRequest`) |
| manager | `ManagerReview` | `approved` (`ManagerReview`), `rejected` (`ManagerReview`), `sentBack`, `dismissed` (`ManagerReview`) |
| finance | `FinanceReview` | `approved` (`FinanceReview`), `rejected` (`FinanceReview`), `dismissed` (`FinanceReview`) |
| buyer (assumed: the owner's answer q1) | `PlaceOrder` | `ordered`, `dismissed` (`PlaceOrder`) |
| (decision) | `CheckAmount` | `aboveLimit`, `withinLimit` |

## Goals

- "the request is ordered and orderNumber holds the order's number" (`ordered`): `PlaceOrder`, role buyer.
- "the manager approved it as last edited" (`ordered`): `ManagerReview`, which every edit of `ReviseRequest` returns to.
- "when amount is above 1000 euros, finance approved it too" (`ordered`): `CheckAmount`, `FinanceReview`.
- "the manager or finance rejected it and no order was placed" (`rejected`): `ManagerReview`, `FinanceReview`, both before `PlaceOrder`.
- "the requester closed the first form and no request was made" (`notSubmitted`): `SubmitRequest`.
- Action "whoever orders records the order number": `PlaceOrder`, role buyer.
