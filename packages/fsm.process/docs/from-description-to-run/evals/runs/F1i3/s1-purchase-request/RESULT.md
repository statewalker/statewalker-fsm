# Result

## Summary

The library holds one process, `PurchaseRequest` (`out/processes/PurchaseRequest`). It takes one purchase request from the requester through the manager's review, finance approval when the amount is above 1000 euros, and ordering by the purchasing team. It ends `ordered` (order number recorded) or `rejected` (by the manager or finance). The mapping to the source is in `MAPPING.md`.

## Verification

From `logs/check/summary.txt`:

```
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 653 cases; 7 reads checked)
paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15
```

The summary has no `ERROR` line and no `warn` line. The mapping check (`logs/mapping.txt`) prints `MAPPING.md: ok`.

The summary also carries these notes:

- The generator reports: `not generated loop FinanceApproval:reask (PurchaseRequest/FinanceApproval: no answer its form schema allows takes reask)`. I have not checked this independently. No path exercises that loop.
- The default check section lists `MAPPING.md` as missing and its names and ends as absent. It ran before this report existed; the rerun recorded in `logs/mapping.txt` is the current result.

## Hierarchy

One part, one round; depth reached: 1.

- `HandleRequest` (depth 1, no sub-parts): `FillRequest`, `ReviewRequest`, `AnswerQuestion`, `RouteByAmount`, `FinanceApproval`, `PlaceOrder`.

Composites flattened because they hid no data: none (`merge.json` `flattened` is empty). Unrefined or missing parts: none.

## Restarts

none

## Ambiguities

Questions and the answers used (assumed, not confirmed by the source's author):

- **q1. Who orders an approved request and records the order number?** A designated purchasing person or team (assumed). The text leaves it open ("whoever orders records the order number"); one purchasing role is enough, and any member of it may place the order, then record the order number.
- **q2. What happens when a request waits too long for the manager, finance or the requester's answer?** It waits indefinitely, with no other end. Settled by the text: "A request ends when it is ordered or when anyone rejects it", so there is no expiry or automatic decision. Reminders are common practice but the text does not ask for them, so none are required.
- **q3. Who reviews the request when the requester is a manager or has no manager on the team?** The requester's own manager or another designated approver, never the requester. The text says "Their manager reviews the request", so a manager's request goes to that manager's own manager; for someone with no manager, a designated approver stands in. That nobody approves their own request is common practice, not text. The review is never skipped, and above 1000 euros finance still approves afterwards.

Choices visible in the chart that the source does not state:

- A declined form is asked again in the same state, so declining neither rejects nor withdraws a request.
- A blank item, reason or order number, or a send-back without a question, is not accepted; the form is asked again.
- "Above 1000 euros" is read as strictly greater: exactly 1000 skips finance (`constants.financeThreshold`).
- After an edited request returns to the manager, the earlier question is shown with it. An edited amount is the one used for the finance routing.

Recorded residue is listed under Departures.

## Departures

- `PurchaseRequest/ReviewRequest` (departure): "Never the requester" is not enforced by the chart: a table rule cannot read who answered a form. The form is addressed to the manager role and tells the manager not to review their own request; the host's role assignment must keep the requester out. No route changes.

The same limit applies to "Their manager": the form is addressed to the `manager` role, so the host must also assign it to the requester's own manager or the designated stand-in.

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_purchasing_team as purchasing team
  PurchaseRequest->>role_requester: FillRequest: asks fillRequest
  role_requester-->>PurchaseRequest: answers fillRequest
  PurchaseRequest->>role_manager: ReviewRequest: asks reviewRequest
  role_manager-->>PurchaseRequest: answers reviewRequest
  PurchaseRequest->>role_requester: AnswerQuestion: asks answerQuestion
  role_requester-->>PurchaseRequest: answers answerQuestion
  PurchaseRequest->>role_finance_team: FinanceApproval: asks financeApproval
  role_finance_team-->>PurchaseRequest: answers financeApproval
  PurchaseRequest->>role_purchasing_team: PlaceOrder: asks placeOrder
  role_purchasing_team-->>PurchaseRequest: answers placeOrder
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ReviewRequest
  Note over PurchaseRequest: again: FinanceApproval —approved→ PlaceOrder
```
