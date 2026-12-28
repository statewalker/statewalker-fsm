# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (700 lines) into 18 files (2586 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 355 cases, 10 from cases.json; 61 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-above-threshold (ordered)
PASS       as-given (ordered)
PASS       edit-edited-asked-again (ordered)
PASS       edit-edited (ordered)
PASS       edit-given-up (rejected)
PASS       finance-rejected-2 (rejected)
PASS       finance-rejected (rejected)
PASS       order-order-refused (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-rejected-2 (rejected)
PASS       review-rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Submit: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: givenUp → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: orderRefused → the end rejected: sent as rejected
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
| `edit-given-up` | `rejected` | `Edit` sends `rejected` (`givenUp`), declined |
| `amount-above-threshold` | `ordered` | `Amount` sends `aboveThreshold` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `finance-rejected-2` | `rejected` | `Finance` sends `rejected`, declined |
| `order-order-refused` | `rejected` | `Order` sends `rejected` (`orderRefused`), declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-asked-again` | `ordered` | `Edit` sends `edited` back to `Review` twice, the second round with the same answers; asked again first (a needed answer left blank): `Submit`, `Review`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A separate orderer role. The team can give it to whoever does the purchasing, and one person may hold it along with other roles. That person records the order number. | assume | roles: orderer; step Order |
| `requester-gives-up` | Where does a request go when the requester gives it up, at the start or instead of answering the manager's question? | It ends rejected, with the requester named as the one who closed it. The text says "A request ends when it is ordered or when anyone rejects it", so a withdrawal counts as the requester rejecting their own request and needs no separate end. | fact | steps Submit and Edit: givenUp sets closedBy to requester and goes to the end rejected |
| `order-not-placed` | What happens when an approved request cannot be ordered, or the orderer declines to order it? | It ends rejected, with the orderer named as the one who closed it. The text says "A request ends when it is ordered or when anyone rejects it", so an approved request that will not be ordered is closed by rejection. As a matter of practice (not stated in the text), a temporary delay does not close it: it stays waiting to be ordered. | fact | step Order: orderRefused sets closedBy to orderer and goes to the end rejected; the form has no deadline and its message says to leave it open during a delay |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the particular requester's own manager.: The model addresses roles, not a person's relation to another; whoever runs the process gives the role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance turning the form down counts as not approving: the request ends rejected.: The source names no other end for a request that is not approved. (source: "when anyone rejects it")
- The manager may send a request back any number of times.: The source gives no bound, and each round goes through a person. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 700 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 18 generated files, 2586 lines; 12 generated paths.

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
  PurchaseRequest->>role_requester: Submit: asks submit
  role_requester-->>PurchaseRequest: answers submit
  Note over PurchaseRequest: ManagerApproval
  PurchaseRequest->>role_manager: Review: asks review
  role_manager-->>PurchaseRequest: answers review
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: Edit —edited→ Review
  PurchaseRequest->>role_finance: Finance: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Finance —approved→ Order
```

