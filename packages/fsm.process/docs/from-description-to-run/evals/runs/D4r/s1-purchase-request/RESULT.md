# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (574 lines) into 14 files (1933 lines). 8 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: PurchaseRequest
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 5 ms)
cases: ok (6 table leaves, 1243 cases, 10 from cases.json; 85 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 8 paths: edit-edited
PASS       amount-above-threshold (ordered)
PASS       edit-edited (ordered)
PASS       edit-rejected (rejected)
PASS       finance-rejected (rejected)
PASS       order-rejected (rejected)
PASS       ordered (ordered)
PASS       rejected (rejected)
PASS       review-rejected (rejected)
  unproved  PurchaseRequest: 5 of 18 pair(s) no path's trace takes, each on a covering route: Fill:reask, Review:reask, Edit:reask, Finance:reask, Order:reask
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
| `edit-edited` | `ordered` | `Edit` sends `edited` back to `Review` twice, the second round with the same answers |
| `review-rejected` | `rejected` | `Review` sends `rejected` |
| `edit-rejected` | `rejected` | `Edit` sends `rejected` |
| `amount-above-threshold` | `ordered` | `Amount` sends `aboveThreshold` |
| `finance-rejected` | `rejected` | `Finance` sends `rejected` |
| `order-rejected` | `rejected` | `Order` sends `rejected` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `who-orders` | Who places the order and records the order number? | A separate purchaser role. The text only says "whoever orders records the order number" and names no one, so this is my choice, not the text's: a distinct role lets each team assign whoever does its buying, including a person who also has another role. | assume | role purchaser; step Order |
| `requester-gives-up` | What happens when the requester gives up the request instead of filling it in or answering the manager's question? | The request ends as rejected. The text gives only two ends, "A request ends when it is ordered or when anyone rejects it", so a requester who gives up counts as rejecting their own request and no separate withdrawn end is needed. | fact | steps Fill and Edit: the declined answer goes to the end rejected |
| `order-not-placed` | What happens when the person ordering cannot or will not place the approved order? | The request ends as rejected, because the text allows only two ends, "ordered" or "anyone rejects it", and gives no route back after approval; if the purchase is still wanted, the requester can raise a new request. A temporary delay is not a refusal: the request just waits to be ordered. | fact | step Order: the declined answer goes to the end rejected; the form has no deadline, so a delay just waits |

## Outside systems and their fakes

None: the process uses no outside system.

## Departures (what the model cannot express)

- The review goes to the manager role, not to the requester's own manager: The model addresses a role, not one particular person; whoever assigns the role picks the right manager. (source: "Their manager reviews the request")

## Assumptions and ambiguities

- An edited request is checked against the threshold again, with its new amount, after the manager approves it: The edit may change the amount, and the request goes through the manager again. (source: "then it goes back to the manager")

## Out of scope

None.

## Agent states

None: no agent states (no real-agent run applies).

## Sizes

- model: 574 lines of JSON; 1 process(es), 6 leaves (0 agent), 7 states with composites;
- library: 14 generated files, 1933 lines; 8 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: Fill: asks fill
  Person-->>PurchaseRequest: answers fill
  PurchaseRequest->>Person: Review: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: Edit: asks edit
  Person-->>PurchaseRequest: answers edit
  PurchaseRequest->>Person: Finance: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: Edit —edited→ Review
  Note over PurchaseRequest: again: Finance —approved→ Order
```

