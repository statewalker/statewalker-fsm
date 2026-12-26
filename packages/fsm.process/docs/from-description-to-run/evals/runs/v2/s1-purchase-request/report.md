# Report: PurchaseRequest

Verdict: verified

## Measures

- processes: 1
- states: 6
- rules: 12
- promptWords: 0
- paths: 3

## Paths

| Path | End | Result |
|---|---|---|
| paths/finance-rejects.json | rejected | passed |
| paths/ordered.json | ordered | passed |
| paths/questions-repeated.json | ordered | passed |

## Questions

### q1

- Question: The manager can send a request back to the requester with a question. How many times can this happen for one request, and what happens when the limit is reached?
- Status: answered
- Answer: No limit. The manager has the same three choices (approve, reject, send back) at every review; a manager who has asked enough can reject.

### q2

- Question: Who places the order for an approved request and records the order number?
- Status: answered
- Answer: A separate role, the orderer: whoever takes on the order

### q3

- Question: What happens to an approved request when the order cannot be placed, for example because the item is unavailable or its price has changed?
- Status: answered
- Answer: It stays approved and waiting until it can be ordered

### q4

- Question: Is there a deadline for the manager's review, the requester's answer, the finance team's decision or the ordering? If so, how long is it and what happens when it passes?
- Status: answered
- Answer: No deadlines; each step waits as long as needed. People chase a slow purchase request informally.

### q5

- Question: Can the requester withdraw a request? If so, at which point, and how does the request then end?
- Status: answered
- Answer: No; a request ends only as ordered or rejected

### q6

- Question: Who reviews a request when the requester has no manager, or when the manager is absent?
- Status: answered
- Answer: The request waits for the manager; every requester is taken to have one

## Assumptions

- When the manager or the finance team declines the form instead of answering it, the request counts as rejected by them.
- When the requester or the orderer declines the form instead of answering it, the form is asked again (the engine's own re-ask event, written as a rule in FillIn, AnswerQuestion and PlaceOrder): the requester cannot withdraw, and an approved request stays waiting until it is ordered.
- An answer that leaves what to buy, the reason or the order number blank, or a send-back without a question, is not accepted: the form is asked again.
- The amount is a number of euros, zero or more, and may have cents: 1000.50 is above 1000 euros and goes to the finance team.
- The requester may answer the manager's question by resubmitting the request unchanged: the form opens filled with the current request, and the text sets no check that something was edited.
- The phases FillInRequest, FinanceApproval and Order hold one state each and share no data inside, so the library has their states FillIn, FinanceReview and PlaceOrder directly in the process; only ManagerReview is a group.

## Untested

How far the proof got: `libraryStage` is `pathsPassed`; send-backs used: design 0, writing 0; joins made: 1. `proofResults.unshown` is empty. Every end (`ordered`, `rejected`) and every loop (manager question and requester answer, FillIn reask, AnswerQuestion reask, PlaceOrder reask) is shown by a path.

Owner answers no path shows:

- q4: "The answer is that there are no deadlines. A scripted run cannot show that no deadline will ever pass; it holds because no ask in the chart declares one."
- q6: "The answer is that the request waits for the manager and every requester is taken to have one. A scripted run always supplies the manager's answer, so it cannot show a missing or absent manager; the chart addresses Review to the manager only, with no stand-in route."

State and event pairs that no path's trace takes (3 of 14, from the check's route walk; each is on a covering route, but no path was written that takes it):

- `PurchaseRequest/ManagerReview/Review:rejected`: no path has the manager reject. The end `rejected` is shown only through the finance team.
- `PurchaseRequest/ManagerReview/Review:reask`: no path has the manager's review asked again.
- `PurchaseRequest/FinanceReview:reask`: no path has the finance review asked again.

The check's generated cases did produce these three events from the rule tables (1269 cases over 5 tables), which tests the rules alone, not a run.

## Failing checks

none

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillIn: asks fillIn
  Person-->>PurchaseRequest: answers fillIn
  Note over PurchaseRequest: ManagerReview
  PurchaseRequest->>Person: Review: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: AnswerQuestion: asks answerQuestion
  Person-->>PurchaseRequest: answers answerQuestion
  Note over PurchaseRequest: again: AnswerQuestion —answered→ Review
  PurchaseRequest->>Person: PlaceOrder: asks placeOrder
  Person-->>PurchaseRequest: answers placeOrder
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```
