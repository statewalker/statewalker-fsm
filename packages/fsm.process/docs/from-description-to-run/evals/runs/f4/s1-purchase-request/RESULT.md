# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (659 lines) into 18 files (2319 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 407 cases, 10 from cases.json; 61 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-request-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-check-above-threshold (ordered)
PASS       as-given (ordered)
PASS       edit-request-dropped (rejected)
PASS       edit-request-edited-asked-again (ordered)
PASS       edit-request-edited (ordered)
PASS       finance-review-refused-2 (rejected)
PASS       finance-review-refused (rejected)
PASS       manager-review-refused-2 (rejected)
PASS       manager-review-refused (rejected)
PASS       order-not-placed (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/ManagerReview: refused → the end rejected: sent as rejected
EVENT   PurchaseRequest/EditRequest: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/FinanceReview: refused → the end rejected: sent as rejected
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
| `edit-request-edited` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` twice, the second round with the same answers |
| `manager-review-refused` | `rejected` | `ManagerReview` sends `rejected` (`refused`) |
| `manager-review-refused-2` | `rejected` | `ManagerReview` sends `rejected` (`refused`), declined |
| `edit-request-dropped` | `rejected` | `EditRequest` sends `rejected` (`dropped`), declined |
| `amount-check-above-threshold` | `ordered` | `AmountCheck` sends `aboveThreshold` |
| `finance-review-refused` | `rejected` | `FinanceReview` sends `rejected` (`refused`) |
| `finance-review-refused-2` | `rejected` | `FinanceReview` sends `rejected` (`refused`), declined |
| `order-not-placed` | `rejected` | `Order` sends `rejected` (`notPlaced`), declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-request-edited-asked-again` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Request`, `ManagerReview`, `EditRequest`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who places the order and records the order number? | A separate orderer role. The text says only "whoever orders records the order number", so it names no particular person; a separate role lets the organisation assign it to whoever does purchasing, including one of the people already involved. | assume | Role orderer, which answers the step Order. |
| `requester-gives-up` | What happens when the requester gives up the request instead of filling it in or answering the manager's question? | It ends rejected. The text names only two ends ("A request ends when it is ordered or when anyone rejects it"), so a requester giving up counts as rejecting their own request, and no separate withdrawn end is needed. | assume | Steps Request and EditRequest: the event dropped goes to the end rejected. |
| `order-not-placed` | What happens when an approved request cannot be ordered? | It ends rejected. The text defines no route back after approval and only two ends, so whoever orders rejects it, and the requester can raise a new request, which then gets fresh approval. | assume | Step Order: the event notPlaced goes to the end rejected. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review goes to the manager role, not to the particular manager of this requester.: The model addresses roles, not one particular person; whoever runs the process gives the role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance member who declines the form rejects the request.: The source gives no other outcome for an approver who does not approve. (source: "when anyone rejects it")
- The manager may send a request back any number of times.: The source gives no limit on the rounds of questions. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 659 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 18 generated files, 2319 lines; 12 generated paths.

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
  PurchaseRequest->>role_requester: EditRequest: asks editRequest
  role_requester-->>PurchaseRequest: answers editRequest
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: EditRequest —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

