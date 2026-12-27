# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (713 lines) into 19 files (2590 lines). 13 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 6 ms)
cases: ok (6 table leaves, 592 cases, 11 from cases.json; 92 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 13 paths: edit-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       as-given (ordered)
PASS       edit-edited-asked-again (ordered)
PASS       edit-edited (ordered)
PASS       edit-rejected (rejected)
PASS       finance-rejected-2 (rejected)
PASS       finance-rejected (rejected)
PASS       order-rejected-2 (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-rejected-2 (rejected)
PASS       review-rejected (rejected)
PASS       threshold-above (ordered)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: notPlaced → the end rejected: sent as rejected
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `Review` twice, the second round with the same answers |
| `review-rejected` | `rejected` | `Review` sends `rejected` |
| `review-rejected-2` | `rejected` | `Review` sends `rejected`, declined |
| `edit-rejected` | `rejected` | `Edit` sends `rejected`, declined |
| `threshold-above` | `ordered` | `Threshold` sends `above` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `finance-rejected-2` | `rejected` | `Finance` sends `rejected`, declined |
| `order-rejected` | `rejected` | `Order` sends `rejected` |
| `order-rejected-2` | `rejected` | `Order` sends `rejected`, declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-asked-again` | `ordered` | `Edit` sends `edited` back to `Review` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Request`, `Review`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A role of its own, the orderer. Whoever does the buying can hold it, including someone who also has another role. This fits "whoever orders records the order number", which ties the step to no existing role. | assume | The role orderer, which answers the step Order. |
| `requester-gives-up` | How does a request end when the requester gives it up, at the start or when asked a question? | It ends rejected. The text names only two ends: "A request ends when it is ordered or when anyone rejects it." A requester giving up counts as rejecting their own request, so no separate withdrawn end is needed. | fact | The event givenUp of the steps Request and Edit goes to the end rejected. |
| `order-not-placed` | What happens when an approved request cannot be ordered? | It ends rejected, with the reason noted if possible. If the need remains, the requester raises a new request, which is approved afresh. This adds no loop or end that the text does not have. | assume | The event notPlaced of the step Order goes to the end rejected; the cell notPlacedReason holds the reason. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the particular requester's own manager: The model addresses forms to roles, not to one person chosen by who started the run. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance member who turns the form down rejects the request: The source gives no other result for an approver who does not approve; the verdict cell records it as unanswered. (source: "when anyone rejects it")
- The manager may send a request back any number of times: The source gives no limit, and each round waits for a person. (source: "A request sent back goes to the requester again")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 713 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 19 generated files, 2590 lines; 13 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: Request: asks request
  role_requester-->>PurchaseRequest: answers request
  Note over PurchaseRequest: ManagerReview
  PurchaseRequest->>role_manager: Review: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: Edit —edited→ Review
  PurchaseRequest->>role_finance: Finance: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Finance —financeApproved→ Order
```

