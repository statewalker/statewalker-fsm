# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (706 lines) into 18 files (2582 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 6 ms)
cases: ok (6 table leaves, 407 cases, 10 from cases.json; 110 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-request-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       as-given (ordered)
PASS       check-amount-above-threshold (ordered)
PASS       edit-request-dropped (rejected)
PASS       edit-request-edited-asked-again (ordered)
PASS       edit-request-edited (ordered)
PASS       finance-review-rejected-2 (rejected)
PASS       finance-review-rejected (rejected)
PASS       manager-review-rejected-2 (rejected)
PASS       manager-review-rejected (rejected)
PASS       ordered (ordered)
PASS       place-order-not-placed (rejected)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/FillRequest: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/EditRequest: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/PlaceOrder: notPlaced → the end rejected: sent as rejected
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
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `manager-review-rejected-2` | `rejected` | `ManagerReview` sends `rejected`, declined |
| `edit-request-dropped` | `rejected` | `EditRequest` sends `rejected` (`dropped`), declined |
| `check-amount-above-threshold` | `ordered` | `CheckAmount` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |
| `finance-review-rejected-2` | `rejected` | `FinanceReview` sends `rejected`, declined |
| `place-order-not-placed` | `rejected` | `PlaceOrder` sends `rejected` (`notPlaced`), declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-request-edited-asked-again` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` twice, the second round with the same answers; asked again first (a needed answer left blank): `FillRequest`, `ManagerReview`, `EditRequest`, `PlaceOrder` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A role of its own, the orderer. The text says "whoever orders records the order number" without naming anyone, and a separate role lets the team give it to whichever person does the buying without changing the process. | assume | roles: orderer; step PlaceOrder has role orderer |
| `order-not-placed` | What happens when an approved request cannot be ordered? | It ends rejected, with the orderer named as the one who stopped it. The text gives only two ends ("A request ends when it is ordered or when anyone rejects it") and provides no way back to the requester after approval. If the purchase is still wanted, the requester can submit a new request, which gets approved afresh. | assume | step PlaceOrder: notPlaced sets rejectedBy to orderer and goes to the end rejected |
| `requester-gives-up` | What happens when the requester gives up the request instead of submitting it or answering the question? | It ends rejected, with the requester named as the one who stopped it. The text gives only two ends ("A request ends when it is ordered or when anyone rejects it"), so a separate withdrawn end is not needed; recording who stopped it keeps a withdrawal distinguishable. | assume | steps FillRequest and EditRequest: dropped sets rejectedBy to requester and goes to the end rejected |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review form goes to the manager role, not to the particular manager of this requester.: The model addresses roles, not one person chosen by who started the run. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance member who declines the form rejects the request.: The source gives no other route for a reviewer who does not approve. (source: "when anyone rejects it")
- The manager may send a request back any number of times.: The source gives no bound. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 706 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 18 generated files, 2582 lines; 12 generated paths.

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
  PurchaseRequest->>role_requester: FillRequest: asks fillRequest
  role_requester-->>PurchaseRequest: answers fillRequest
  Note over PurchaseRequest: Review
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: EditRequest: asks editRequest
  role_requester-->>PurchaseRequest: answers editRequest
  Note over PurchaseRequest: again: EditRequest —edited→ ManagerReview
  PurchaseRequest->>role_finance: FinanceReview: asks financeReview
  role_finance-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: PlaceOrder: asks placeOrder
  role_orderer-->>PurchaseRequest: answers placeOrder
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```

