# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (704 lines) into 18 files (2580 lines). 12 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 347 cases, 10 from cases.json; 64 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 12 paths: edit-edited-asked-again
  branches: 2 decision branches, 2 taken by a path
PASS       amount-large (ordered)
PASS       as-given (ordered)
PASS       edit-edited-asked-again (ordered)
PASS       edit-edited (ordered)
PASS       edit-given-up (rejected)
PASS       finance-rejected-2 (rejected)
PASS       finance-rejected (rejected)
PASS       manager-rejected-2 (rejected)
PASS       manager-rejected (rejected)
PASS       order-order-refused (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: Finance:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   PurchaseRequest/Request: givenUp → the end rejected: sent as rejected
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
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `Manager` twice, the second round with the same answers |
| `manager-rejected` | `rejected` | `Manager` sends `rejected` |
| `manager-rejected-2` | `rejected` | `Manager` sends `rejected`, declined |
| `edit-given-up` | `rejected` | `Edit` sends `rejected` (`givenUp`), declined |
| `amount-large` | `ordered` | `Amount` sends `large` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `finance-rejected-2` | `rejected` | `Finance` sends `rejected`, declined |
| `order-order-refused` | `rejected` | `Order` sends `rejected` (`orderRefused`), declined |
| `as-given` | `ordered` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `edit-edited-asked-again` | `ordered` | `Edit` sends `edited` back to `Manager` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Request`, `Manager`, `Edit`, `Order` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who orders an approved request and records the order number? | A separate orderer role. The text says only "whoever orders records the order number" and names no one; in practice this is a purchasing duty that can be assigned to whoever handles buying. | assume | The role orderer, who answers the step Order. |
| `requester-gives-up` | Where does a request go when the requester gives it up instead of filling it in or answering the manager's question? | It ends rejected, with rejectedBy naming the requester. The text gives only two endings, ordered or rejected ("when anyone rejects it"), so a withdrawal needs no third one. | assume | The declined answers (givenUp) of the steps Request and Edit: they set rejectedBy to requester and go to the end rejected. |
| `cannot-order` | What happens when an approved request cannot be ordered (whoever orders declines)? | It ends rejected, with rejectedBy naming the orderer. The text provides no route back after approval, and a changed request can be submitted as a new one so that it is approved again. | assume | The declined answer (orderRefused) of the step Order: it sets rejectedBy to orderer and goes to the end rejected. |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the manager role, not to the particular requester's own manager: The model can address only roles, not a person related to the one who started the run. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- An edited request is judged by its new amount: The amount is compared after the manager's approval, so finance decides on what the manager approved. (source: "When the amount is above 1000 euros")
- The manager may send a request back any number of times: The source gives no bound, and each round goes through a person. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 704 lines of JSON; 1 process(es), 6 leaves (0 agent), 8 states with composites;
- library: 18 generated files, 2580 lines; 12 generated paths.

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
  Note over PurchaseRequest: ManagerReview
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

