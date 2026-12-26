# Result

## Summary

The library turns one purchase request into either a recorded order or a recorded rejection. It has one process, `PurchaseRequest`, with six states: `SubmitRequest`, `ManagerReview`, `EditRequest`, `CheckAmount`, `FinanceReview` and `RecordOrder`. It has one parameter, `financeThreshold` (default 1000 euros), and two ends, `ordered` and `rejected`.

One point to check: `rejected` is also reached when the requester or the purchaser declines a form (see Ambiguities).

## Verification

From `out/logs/check/summary.txt`:

```
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 815 cases; 14 reads checked)
paths: 8 generated for PurchaseRequest (8 pass, 0 fail), 4 not generated; ends 2/2, decision branches 10/13
```

The summary has no `ERROR` line and no `warn` line. All 8 generated paths pass.

Four cases were not generated, so no path tests them:

- `FinanceReview:reask`: the approval form allows no answer that is asked again.
- `SubmitRequest:rejected`, `EditRequest:rejected`, `RecordOrder:rejected`: only a declined or expired form takes these branches, and no answer allowed by the form schema does that. These three of the 13 decision branches are untested by paths.

The declined-or-expired rows of `ManagerReview` and `FinanceReview` share the `rejected` event with an ordinary rejection. The generated rejection paths answer `reject`, so they do not test those rows either.

## Hierarchy

| Part | Sub-parts | Depth |
|---|---|---|
| `HandleRequest` | none | 1 |

`HandleRequest` covers all six states of `PurchaseRequest`. One refinement round ran, with no verify rounds. No composite was flattened (`merge.json` `flattened` is empty), and no part is unrefined or missing.

## Restarts

none

## Ambiguities

Questions:

- **q1. Who places the order and records the order number?** Answer used (an assumption): a separate purchasing role. The text only says "whoever orders records the order number" and names no one. Keeping ordering apart from requesting and approving is common practice, not text. Any one person in that role may place the order, and the same person records the number.
- **q2. What happens when someone does not act?** Answer used: the request waits indefinitely. The text gives no deadline, reminder or escalation, and says "A request ends when it is ordered or when anyone rejects it", which rules out closing it after a time limit.

The parts recorded no residue. These assumptions are read from the chart itself:

- **Declined or expired forms end the request as `rejected`.** This applies to all five forms, including the requester's and the purchaser's. It reads "anyone rejects it" broadly. The draft contract (`rough.json`) and the root outcome describe rejection by the manager or finance only, and the chart's own outcome says just "its rejection is recorded". Confirm that a requester or purchaser may end a request this way.
- **Expiry.** The chart sets no deadline. If the host running it expires a form anyway, the request ends as `rejected`, which would go against the answer to q2.
- "Above 1000 euros" is strict: exactly 1000 needs no finance approval.
- A send-back needs a non-blank question.
- A rejection reason is optional.
- The requester answers the question only by editing the item, reason or amount. There is no separate reply field. The manager sees the earlier question and the current values.
- An edited request goes to the manager again, and the finance threshold is applied to the edited amount.

## Departures

none

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_purchaser as purchaser
  PurchaseRequest->>role_requester: SubmitRequest: asks request
  role_requester-->>PurchaseRequest: answers request
  PurchaseRequest->>role_manager: ManagerReview: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: EditRequest: asks edit
  role_requester-->>PurchaseRequest: answers edit
  PurchaseRequest->>role_finance: FinanceReview: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_purchaser: RecordOrder: asks order
  role_purchaser-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: EditRequest —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ RecordOrder
```
