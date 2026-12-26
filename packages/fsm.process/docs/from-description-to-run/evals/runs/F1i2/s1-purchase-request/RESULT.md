# Result: purchase requests

## Summary

The library has one process, `PurchaseRequest`. The requester fills in a request and the manager approves, rejects or sends it back with a question. A request above 1000 euros then needs the finance team's approval. A purchaser records the order number. It ends `ordered` or `rejected`.

States: `FillRequest`, `ManagerReview`, `EditRequest`, `RouteByAmount`, `FinanceReview`, `RecordOrder`.

## Verification

From `out/logs/check/summary.txt`, verbatim:

```
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 300 cases; 7 reads checked)
paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15
```

`out/logs/check/summary.txt` has no `ERROR` line and no `warn` line. The static line reports `0 warning(s)`.

Other findings in that file:

- The generator reports: `not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)`. The state asks for an approval, whose answer is approve or reject.
- `unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask`: the same pair, so no path run exercises it.
- Under `## default check`, the `MAPPING.md: missing or empty`, `MAPPING.md lacks: …` and `MAPPING.md Goals: …` lines come from a run made before this report wrote `MAPPING.md`. The mapping check run now prints `MAPPING.md: ok` (`out/logs/mapping.txt`). The path summary was not rerun.

## Hierarchy

- `HandleRequest` (depth 1, no sub-parts). Its states are `FillRequest`, `ManagerReview`, `EditRequest`, `RouteByAmount`, `FinanceReview` and `RecordOrder`, which sit directly in the `PurchaseRequest` chart.

Depth reached: 1. Rounds: 2. Composites flattened because they hid no data: none (`merge.json` `flattened` is empty). No part was left unrefined or missing.

## Restarts

- Level 0, round 1: asked by `HandleRequest`; proposed adding an exit `cancelled`, because a requester or purchaser can decline a form and the contract covered only an approver's decline; outcome: sent to Revise.
- Level 0, round 2 (revision, owner root): the proposal was not accepted, because the source names only two ends. The meaning of `rejected` was widened to anyone asked to act. No inputs, outputs, exit names or transitions changed (`contractsChanged` is empty), and `HandleRequest` was refined again.

## Ambiguities

- q1, "Who orders an approved request and records the order number?" Answer used: "assume: A separate purchasing role." The text says "whoever orders records the order number" and names nobody. Keeping ordering apart from requesting and approving is common practice. The person who places the order records the number. Role: `purchaser`.
- Assumption from the revision: declining a step counts as rejecting the request ("anyone rejects it"). This includes a requester who declines to fill in or edit it, and a purchaser who declines to record the order.
- Chart choices to confirm:
  - "Above 1000 euros" is strict: exactly 1000 skips finance.
  - A send-back without a question is asked again.
  - The send-back loop has no limit.
  - The amount may be 0 or more.
- Residue: none recorded.

## Departures

None (`out/logs/residue.json` lists no states).

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_purchaser as purchaser
  PurchaseRequest->>role_requester: FillRequest: asks fillRequest
  role_requester-->>PurchaseRequest: answers fillRequest
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: EditRequest: asks editRequest
  role_requester-->>PurchaseRequest: answers editRequest
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_purchaser: RecordOrder: asks recordOrder
  role_purchaser-->>PurchaseRequest: answers recordOrder
  Note over PurchaseRequest: again: EditRequest —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ RecordOrder
```
