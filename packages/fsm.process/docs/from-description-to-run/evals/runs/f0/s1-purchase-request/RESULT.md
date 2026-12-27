# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (599 lines) into 16 files (1993 lines). 10 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 449 cases, 10 from cases.json; 80 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 10 paths: edit-edited
  branches: 2 decision branches, 2 taken by a path
PASS       amount-above-threshold (ordered)
PASS       edit-edited (ordered)
PASS       edit-rejected (rejected)
PASS       finance-review-rejected-2 (rejected)
PASS       finance-review-rejected (rejected)
PASS       manager-review-rejected-2 (rejected)
PASS       manager-review-rejected (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 5 of 18 pair(s) no path's trace takes, each on a covering route: Request:reask, ManagerReview:reask, Edit:reask, FinanceReview:reask, Order:reask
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
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `ManagerReview` twice, the second round with the same answers |
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `manager-review-rejected-2` | `rejected` | `ManagerReview` sends `rejected`, declined |
| `edit-rejected` | `rejected` | `Edit` sends `rejected`, declined |
| `amount-above-threshold` | `ordered` | `Amount` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |
| `finance-review-rejected-2` | `rejected` | `FinanceReview` sends `rejected`, declined |
| `order-rejected` | `rejected` | `Order` sends `rejected`, declined |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A separate orderer role, which anyone who orders can take. The text says "whoever orders records the order number" and ties ordering to neither the requester nor finance. | fact | Role orderer; PurchaseRequest step Order (role orderer). |
| `requester-gives-up` | What happens when the requester gives up the request, at the start or when it is sent back with a question? | It ends rejected. The text gives only two ways to end ("A request ends when it is ordered or when anyone rejects it"), so no separate withdrawn end is needed; a requester who gives up counts as rejecting their own request. | assume | PurchaseRequest steps Request and Edit: givenUp goes to the end rejected. |
| `order-not-placed` | What happens when an approved request cannot be ordered? | It ends rejected. The text does not cover a failed order, and this is the smallest choice that keeps to its two endings; the requester can raise a new request, which goes through approval again. | assume | PurchaseRequest step Order: notPlaced goes to the end rejected. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the particular requester's own manager: The model can only address a role; whoever runs the process gives that role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance member who declines the form rejects the request: The source gives them no other way to stop a request. (source: "when anyone rejects it")
- The manager may send a request back any number of times: The source gives no limit, and each round waits for a person. (source: "A request sent back goes to the requester again")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 599 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 16 generated files, 1993 lines; 10 generated paths.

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
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Edit —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —financeApproved→ Order
```

