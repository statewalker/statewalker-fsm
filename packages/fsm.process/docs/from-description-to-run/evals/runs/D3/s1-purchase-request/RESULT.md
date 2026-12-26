# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (517 lines) into 14 files (1804 lines). 8 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 1243 cases, 10 from cases.json; 125 ms)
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
EVENT   PurchaseRequest/Request: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/ManagerReview: managerRejected → the end rejected: sent as rejected
EVENT   PurchaseRequest/EditRequest: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/FinanceReview: financeRejected → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: orderRecorded → the end ordered: sent as ordered
EVENT   PurchaseRequest/Order: orderRefused → the end rejected: sent as rejected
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
| `who-orders` | Who orders an approved request and records the order number? | A separate orderer (a purchasing or office role). The text says only "whoever orders records the order number", so it names no particular person; a distinct role, which one person such as an office manager can hold, fits that wording and keeps ordering apart from requesting. | assume | The role orderer, which the step Order addresses. |
| `requester-gives-up` | What happens when the requester gives up instead of filling in the request or answering the manager's question? | The request ends as rejected. The text allows only two ends, "A request ends when it is ordered or when anyone rejects it", and a requester who gives up counts as "anyone" rejecting it, so no separate withdrawn end is needed. | fact | The givenUp answer of the steps Request and EditRequest, routed to the end rejected. |
| `order-not-placed` | What happens when the person ordering cannot or will not place an approved order? | The request ends as rejected. The text says "A request ends when it is ordered or when anyone rejects it" and gives no route back from ordering. A mere delay, such as an item out of stock for a while, is not a rejection: the request stays waiting to be ordered. | fact | The orderRefused answer of the step Order, routed to the end rejected; the form's message says to leave a delayed order open. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the role manager, not to the particular requester's manager.: The model addresses a form to a role, not to one person; whoever runs the process gives the role to the right manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

None.

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 517 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 14 generated files, 1804 lines; 8 generated paths.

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

