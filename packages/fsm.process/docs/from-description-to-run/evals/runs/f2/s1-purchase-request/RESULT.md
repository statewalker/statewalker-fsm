# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (663 lines) into 18 files (2431 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 5 ms)
cases: ok (6 table leaves, 407 cases, 10 from cases.json; 75 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-above-threshold (ordered)
PASS       as-given (ordered)
PASS       edit-edited-asked-again (ordered)
PASS       edit-edited (ordered)
PASS       edit-rejected (rejected)
PASS       finance-review-rejected-2 (rejected)
PASS       finance-review-rejected (rejected)
PASS       manager-review-rejected-2 (rejected)
PASS       manager-review-rejected (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: orderDeclined → the end rejected: sent as rejected
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `ManagerReview` twice, the second round with the same answers |
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `manager-review-rejected-2` | `rejected` | `ManagerReview` sends `rejected`, declined |
| `edit-rejected` | `rejected` | `Edit` sends `rejected`, declined |
| `amount-above-threshold` | `ordered` | `Amount` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |
| `finance-review-rejected-2` | `rejected` | `FinanceReview` sends `rejected`, declined |
| `order-rejected` | `rejected` | `Order` sends `rejected`, declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-asked-again` | `ordered` | `Edit` sends `edited` back to `ManagerReview` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Request`, `ManagerReview`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who places the order and records the order number? | A separate orderer role. The text says "whoever orders records the order number" without naming the requester, manager or finance, so ordering is its own duty. One person may hold that role alongside another. | assume | role orderer; step Order |
| `requester-gives-up` | How does a request end when the requester gives it up, on filling it in or when asked a question? | It ends rejected. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." A requester giving up a request counts as that requester rejecting it, so no separate withdrawn end is needed. | fact | steps Request and Edit: givenUp → end rejected |
| `order-not-placed` | What happens when whoever orders declines to order an approved request? | It ends rejected. The text says "A request ends when it is ordered or when anyone rejects it" and gives no route back from ordering, so an orderer who declines is rejecting the request. | assume | step Order: orderDeclined → end rejected |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review goes to the manager role, not to the particular manager of this requester: The model addresses forms to roles only; whoever runs the process gives the manager role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- The manager may send a request back any number of times: The source gives no bound, and each round goes through a person. (source: "then it goes back to the manager")
- An approver who turns the form down without a verdict rejects the request: The source names no other end for a request that is not approved. (source: "when anyone rejects it")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 663 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 18 generated files, 2431 lines; 12 generated paths.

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
  Note over PurchaseRequest: Review
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: Edit —edited→ ManagerReview
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

