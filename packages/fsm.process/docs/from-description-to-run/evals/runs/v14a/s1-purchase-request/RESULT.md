# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (846 lines) into 20 files (3060 lines). 14 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 1598 cases, 11 from cases.json; 145 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 14 paths: edit-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-large (ordered)
PASS       as-given (ordered)
PASS       edit-dropped (rejected)
PASS       edit-edited-asked-again (ordered)
PASS       edit-edited (ordered)
PASS       finance-rejected-2 (rejected)
PASS       finance-rejected (rejected)
PASS       manager-rejected-2 (rejected)
PASS       manager-rejected (rejected)
PASS       order-not-placed-2 (rejected)
PASS       order-not-placed (rejected)
PASS       order-rejected-sets-2 (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/Edit: dropped → the end rejected: sent as rejected
EVENT   PurchaseRequest/Order: notPlaced → the end rejected: sent as rejected
```

## Acceptance criteria nothing proves

None: each has a check, a judge or a person (MAPPING.md).

## Review

One reader compared the source with the contracts of the processes (goal, acceptance criteria, parameters, ends, results), seeing nothing of their insides. One reader for each process compared it, as generated, with its own contract, seeing neither the source nor the insides of the processes it starts.

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | PurchaseRequest | 0 | 0 | 0 |
| 1 | contracts | 1 | 0 | 0 |
| 2 | PurchaseRequest | 0 | 0 | 0 |
| 2 | contracts | 0 | 0 | 0 |

Sent to the writer:

- high `PurchaseRequest`: No criterion, end or result says that the manager can send the request back with a question, that the requester answers it by editing the request, and that it then returns to the manager; nor that finance can only approve or reject. The criterion about approval 'after its last edit' only implies that edits may happen. A process where the manager can only approve or reject, where the requester never sees the question, or where finance sends requests back would still satisfy the contract. (it says: "The manager approves it, rejects it, or sends it back to the requester with a question.") Suggested: Add a criterion: whenever the manager sent the request back with a question, the requester was given that question and answered it by editing the request, and the manager then reviewed it again; only the manager sends requests back, finance only approves or rejects.

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `Manager` twice, the second round with the same answers |
| `manager-rejected` | `rejected` | `Manager` sends `rejected` |
| `manager-rejected-2` | `rejected` | `Manager` sends `rejected`, declined |
| `edit-dropped` | `rejected` | `Edit` sends `rejected` (`dropped`), declined |
| `amount-large` | `ordered` | `Amount` sends `large` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `finance-rejected-2` | `rejected` | `Finance` sends `rejected`, declined |
| `order-not-placed` | `rejected` | `Order` sends `rejected` (`notPlaced`) |
| `order-not-placed-2` | `rejected` | `Order` sends `rejected` (`notPlaced`), declined |
| `order-rejected-sets-2` | `rejected` | `Order` sets `orderRefusal` where not `has(answer.reason)` |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-asked-again` | `ordered` | `Edit` sends `edited` back to `Manager` twice, the second round with the same answers; asked again first (a needed answer left blank): `Request`, `Manager`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `whoOrders` | Who orders an approved request and records the order number? | A separate orderer (whoever does the buying). This is a role, so one person may hold it alongside another role where that is how buying is done. | assume | The role orderer, who answers PurchaseRequest/Order. |
| `notOrdered` | Where does an approved request go when whoever orders cannot or will not order it? | It ends rejected. The text gives only two ends ("A request ends when it is ordered or when anyone rejects it"), so an orderer who cannot or will not order rejects it, ideally with a reason. Sending it back would add a loop the text does not have. | assume | PurchaseRequest/Order: the event notPlaced goes to the end rejected; rejectedBy names the orderer and orderRefusal holds the optional reason. |
| `requesterGivesUp` | How does a request end when the requester gives it up, at the start or instead of answering the manager's question? | It ends rejected, naming the requester. The text gives only two ends ("A request ends when it is ordered or when anyone rejects it"), and counting a withdrawal as the requester's rejection avoids adding a third. | assume | PurchaseRequest/Request and PurchaseRequest/Edit: the event dropped goes to the end rejected; rejectedBy names the requester. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the one person who manages this requester: The model addresses roles, not a particular person: whoever starts the run gives the role to the requester's manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- A manager or finance team member who declines the form rejects the request: The source gives no other end for a request that is not approved. (source: "when anyone rejects it")
- The manager may send a request back any number of times: The source gives no bound, and each round goes through a person. (source: "then it goes back to the manager")
- The rejected end names who turned the request down: The source lets anyone reject; the caller needs to know who did. (source: "when anyone rejects it")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 846 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 20 generated files, 3060 lines; 14 generated paths.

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
  PurchaseRequest->>role_manager: Manager: asks manager
  role_manager-->>PurchaseRequest: answers manager
  PurchaseRequest->>role_requester: Edit: asks edit
  role_requester-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: Edit —edited→ Manager
  PurchaseRequest->>role_finance: Finance: asks finance
  role_finance-->>PurchaseRequest: answers finance
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Finance —approved→ Order
```

