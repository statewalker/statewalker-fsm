# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (573 lines) into 12 files (1840 lines). 6 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 1243 cases, 10 from cases.json; 75 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 6 paths: edit-request-edited
PASS       amount-check-above-threshold (ordered)
PASS       edit-request-edited (ordered)
PASS       finance-review-rejected (rejected)
PASS       manager-review-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
  unproved  PurchaseRequest: 7 of 18 pair(s) no path's trace takes, each on a covering route: Request:reask, ManagerReview:reask, EditRequest:rejected, EditRequest:reask, FinanceReview:reask, Order:rejected, Order:reask
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `ordered` | `ordered` | the shortest route to the end `ordered` |
| `rejected` | `rejected` | the shortest route to the end `rejected` |
| `edit-request-edited` | `ordered` | `EditRequest` sends `edited` back to `ManagerReview` twice, the second round with the same answers |
| `manager-review-rejected` | `rejected` | `ManagerReview` sends `rejected` |
| `amount-check-above-threshold` | `ordered` | `AmountCheck` sends `aboveThreshold` |
| `finance-review-rejected` | `rejected` | `FinanceReview` sends `rejected` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who places the order and records the order number? | A separate purchaser role. The text says only "whoever orders records the order number" and names neither the requester nor finance. A role of its own can be given to whichever person or team does the buying, and keeps ordering apart from requesting, which is common purchasing practice (practice, not text). | assume | role purchaser, step Order |
| `requester-gives-up` | What happens when the requester gives up the request, instead of filling it in or answering the manager's question? | It ends as rejected. The text gives only two ends, "A request ends when it is ordered or when anyone rejects it", so a requester who gives up is treated as rejecting their own request. No separate withdrawn end is needed. | assume | the declined answer (rejected) of Request and EditRequest goes to the end rejected |
| `cannot-order` | What happens when an approved request cannot be ordered? | It ends as rejected, by whoever was to order it, ideally with the reason noted (practice, not text). The text allows only two ends, "ordered or when anyone rejects it", and provides no way back to the requester after approval. If the purchase is still wanted in a changed form, a new request goes through approval again. | assume | the declined answer (rejected) of Order goes to the end rejected |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review is addressed to the role manager, not to the particular requester's own manager.: The model addresses a role, not a person related to the requester. (source: "Their manager reviews the request")
- The reason an approved request cannot be ordered is not recorded.: The purchaser declines the order form, and a decline carries no fields; the owner calls the reason ideal, not required, and the source does not ask for it. (source: "Once approved, the request is ordered")

## Assumptions and ambiguities

None.

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 573 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 12 generated files, 1840 lines; 6 generated paths.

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
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

