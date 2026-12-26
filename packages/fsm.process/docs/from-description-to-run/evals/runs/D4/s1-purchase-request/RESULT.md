# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (559 lines) into 14 files (1946 lines). 8 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 1243 cases, 10 from cases.json; 77 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 8 paths: edit-request-edited
PASS       amount-check-above-threshold (ordered)
PASS       edit-request-edited (ordered)
PASS       edit-request-rejected (rejected)
PASS       finance-review-rejected (rejected)
PASS       manager-review-rejected (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 5 of 18 pair(s) no path's trace takes, each on a covering route: Request:reask, ManagerReview:reask, EditRequest:reask, FinanceReview:reask, Order:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: withdrawn → the end rejected: sent as rejected
EVENT   PurchaseRequest/EditRequest: withdrawn → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: orderDeclined → the end rejected: sent as rejected
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-request-edited` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` twice, the second round with the same answers |
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `edit-request-rejected` | `rejected` | `EditRequest` sends `rejected` |
| `amount-check-above-threshold` | `ordered` | `AmountCheck` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |
| `order-rejected` | `rejected` | `Order` sends `rejected` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who places the order and records the order number? | A buyer (one role for whoever orders). The text says "whoever orders records the order number" without tying ordering to the requester, manager or finance, so keep it a separate role that any of them, or someone else, can be assigned to. | fact | The role buyer, separate from the others, on the step Order. |
| `give-up` | The source ends a request only when it is ordered or rejected. Where does it go when the requester gives it up, or the approved request cannot be ordered? | It ends as rejected. The text allows only two ends ("A request ends when it is ordered or when anyone rejects it"), so a request that is given up or cannot be ordered counts as rejected by whoever stops it, ideally with a short reason noted. A separate cancelled end is not needed. The text does not itself cover these cases. | assume | Request, EditRequest and Order: a decline goes to the end rejected; there is no cancelled end. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the particular requester's own manager: The model addresses a role, not one person; whoever runs the process assigns the requester's manager to it. (source: "Their manager reviews the request")
- No reason is recorded when the requester gives up or the buyer does not order: Declining a form carries no fields to record a reason from; the owner asked for one only ideally, and the source asks for none. (source: "A request ends when it is ordered or when anyone rejects it")

## Assumptions and ambiguities

None.

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 559 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 14 generated files, 1946 lines; 8 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: Request: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ManagerReview: asks managerReview
  Person-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>Person: EditRequest: asks editRequest
  Person-->>PurchaseRequest: answers editRequest
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: EditRequest —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —financeApproved→ Order
```

