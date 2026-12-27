# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (663 lines) into 16 files (2203 lines). 10 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 407 cases, 10 from cases.json; 64 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 10 paths: edit-edited
  branches: 2 decision branches, 2 taken by a path
PASS       amount-above-threshold (ordered)
PASS       edit-edited (ordered)
PASS       edit-rejected (rejected)
PASS       finance-rejected-2 (rejected)
PASS       finance-rejected (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-rejected-2 (rejected)
PASS       review-rejected (rejected)
  unproved  PurchaseRequest: 5 of 18 pair(s) no path's trace takes, each on a covering route: Request:reask, ManagerReview/Review:reask, ManagerReview/Edit:reask, Finance:reask, Order:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: notOrdered → the end rejected: sent as rejected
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
| `amount-above-threshold` | `ordered` | `Amount` sends `aboveThreshold` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `finance-rejected-2` | `rejected` | `Finance` sends `rejected`, declined |
| `order-rejected` | `rejected` | `Order` sends `rejected`, declined |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A buyer, a role of its own. The text leaves it open ("whoever orders records the order number"), and a separate role lets the team give ordering to whichever person or people it likes without changing the process. | assume | The role buyer (assumed) holds the step Order. |
| `requester-gives-up` | What happens when the requester gives the request up, for instance instead of answering the manager's question? | It ends rejected. The text names only two ends, "A request ends when it is ordered or when anyone rejects it", and "anyone" includes the requester, so no separate withdrawn end is needed. | fact | The event dropped of the steps Request and Edit goes to the end rejected. |
| `order-not-placed` | What happens when the person ordering cannot or will not place the order of an approved request? | It ends rejected. The text gives no route back after approval, and "A request ends when it is ordered or when anyone rejects it" lets the person ordering reject it; if the purchase is still wanted, the requester can raise a new request, which gets approved afresh. | fact | The event notOrdered of the step Order goes to the end rejected. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review goes to the manager role, not to the particular manager of this requester: The model addresses a role, not one person found from another; whoever runs the process gives the manager role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance turning their form down without a verdict counts as a rejection: The source gives them no other way out, and nothing may be ordered without their approval; the verdict cell says unanswered. (source: "when anyone rejects it")
- The number of times the manager may send a request back is not bounded: The source gives no bound, and each round goes through a person who can end it. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 663 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 16 generated files, 2203 lines; 10 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance as finance
  actor role_buyer as buyer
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
  PurchaseRequest->>role_buyer: Order: asks order
  role_buyer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Finance —approved→ Order
```

