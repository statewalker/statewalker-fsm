# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (567 lines) into 14 files (1922 lines). 8 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 1243 cases, 10 from cases.json; 97 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 8 paths: edit-edited
PASS       amount-check-above-threshold (ordered)
PASS       edit-edited (ordered)
PASS       edit-rejected (rejected)
PASS       finance-review-rejected (rejected)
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

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `ManagerReview` twice, the second round with the same answers |
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `edit-rejected` | `rejected` | `Edit` sends `rejected` |
| `amount-check-above-threshold` | `ordered` | `AmountCheck` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |
| `order-rejected` | `rejected` | `Order` sends `rejected` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `orderer` | Who places the order and records the order number once a request is approved? | A separate orderer role (anyone in charge of ordering). The text says "whoever orders records the order number" and ties ordering to none of the requester, manager or finance. One person may hold this role alongside another. | fact | role orderer; step Order (role orderer) |
| `order-not-placed` | What happens when an approved request cannot be ordered, so whoever orders declines the step? | The request ends rejected. The text allows only two endings, "when it is ordered or when anyone rejects it", so an approved request that will not be ordered is rejected by whoever orders. This applies only when the order is definitively declined; a temporary delay leaves the request waiting to be ordered. | assume | step Order: declined answer notPlaced -> end rejected; the form waits, with no deadline, until answered |
| `requester-gives-up` | What happens when the requester gives up instead of filling in the request or answering the manager's question? | The request ends rejected. The text gives only two endings, "when it is ordered or when anyone rejects it", so a requester who gives up counts as rejecting their own request and no separate withdrawn state is needed. | assume | steps Request and Edit: declined answer givenUp -> end rejected |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- "Their manager" is the manager role, not the particular requester's own manager: The model addresses a role, not one person. (source: "Their manager reviews the request")

## Assumptions and ambiguities

None.

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 567 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 14 generated files, 1922 lines; 8 generated paths.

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
  PurchaseRequest->>Person: Edit: asks edit
  Person-->>PurchaseRequest: answers edit
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Edit —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

