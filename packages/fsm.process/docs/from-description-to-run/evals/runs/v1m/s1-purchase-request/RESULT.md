# RESULT: purchase request

Every path passed (`verified` = true). The library is in `processes/`; the lint of `MAPPING.md` is ok.

## Check

`logs/check/summary.txt`:

```
MAPPING.md: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)
cases: ok (6 table leaves, 275 cases, 2 from cases.json; 52 ms)
  paths-needed: 3 crossings, 3 covered, 0 no path checks; keep 1 of 3 paths: same-question
PASS       happy (ordered)
PASS       order-declined (rejected)
PASS       same-question (ordered)
  unproved  PurchaseRequest: 9 of 18 pair(s) no path's trace takes, each on a covering route: FillIn:rejected, FillIn:reask, ManagerReview:rejected, ManagerReview:reask, EditRequest:rejected, EditRequest:reask, FinanceReview:rejected, FinanceReview:reask, Order:reask
```

## Paths

| path | ends at |
| --- | --- |
| `paths/happy.json` (above the threshold, finance approves) | `ordered` |
| `paths/order-declined.json` (within the threshold, the orderer declines) | `rejected` |
| `paths/same-question.json` (sent back twice with the same question, then approved) | `ordered` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | A separate orderer (for example, a purchasing person). The text only says "whoever orders records the order number" and names no one; I would accept a separate role because it is distinct from the requester, manager and finance team the text does name, and it keeps ordering apart from asking and approving. The same person may hold more than one role in a small team. | assume | expert |
| `states:decline-after:Order` | When whoever orders declines to order a request that has all its approvals, how does the request end? | It ends as rejected, like a refusal by the manager or finance. The text allows only two endings: "A request ends when it is ordered or when anyone rejects it." "Anyone" includes whoever orders, so no separate notOrdered ending is needed. | fact | expert |
| `states:condition:EditRequest` | May the requester send the request back to the manager without having changed it? | Yes: whatever the requester resubmits goes back to the manager, who judges it. The text expects the requester to answer "by editing the request, and then it goes back to the manager", but sets no check that something changed; the manager can send it back again or reject it if the question is not answered. | assume | expert |

No question is left open.

## Assumptions

- `cast:who-orders`: a separate orderer role. Reason: the source says only "whoever orders records the order number" and names no one; a separate role keeps ordering apart from asking and approving. One person may hold several roles.
- `states:condition:EditRequest`: an unchanged request may be resubmitted. Reason: the source sets no check that something changed; the manager can send it back again or reject it.

## Outside resources

None: the process uses only forms answered by people, so there is no fake.

## Ambiguities and decisions

- Who orders: a separate orderer role (assumed).
- The orderer declines an approved request: it ends `rejected`, since the source names only two endings.
- Resubmitting without a change: allowed (assumed).
- The requester declines the first form or the edit: the model ends it `rejected`, reading "anyone rejects it" to include the requester. No question was asked about this.

## Verification layers

From `logs/layers.txt`, quoted:

- routes: `routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 4 ms)`
- rules: `cases: 1 finding(s) (6 table leaves, 273 cases, 0 from cases.json; 97 ms)`
- data-flow crossings: `paths-needed: 3 crossings, 0 covered, 3 no path checks; keep 0 of 0 paths:`

```
RULE  NO CASE     PurchaseRequest/CheckAmount: aboveThreshold: no case makes its rule hold (when double(vars.request.amountEur) > double(params.financeThresholdEur)); it reads vars.request, params.financeThresholdEur together: give a case in processes/cases.json, or fix the rule
unreached PurchaseRequest/CheckAmount: rule 1 (aboveThreshold) never holds in 17 cases
NEEDED      PurchaseRequest: var request (FillIn, EditRequest → ManagerReview, EditRequest, CheckAmount, FinanceReview, Order): no path checks it where it is used
NEEDED      PurchaseRequest: var managerQuestion (ManagerReview → EditRequest): no path checks it where it is used
NEEDED      PurchaseRequest: file request.md (ManagerReview → FinanceReview, Order): no path checks it where it is used
```

`logs/layers.txt` was written before `processes/cases.json` and the paths had their effect: it shows 0 cases from `cases.json` and no path. The later check in `logs/check/summary.txt` reports `cases: ok` (275 cases, 2 from `cases.json`) and 3 of 3 crossings covered, so the finding and the `NEEDED` lines above are not open in that check.

Agents: measured only by real-* runs.

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillIn: asks fillIn
  Person-->>PurchaseRequest: answers fillIn
  PurchaseRequest->>Person: ManagerReview: asks managerReview
  Person-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>Person: EditRequest: asks editRequest
  Person-->>PurchaseRequest: answers editRequest
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: EditRequest —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Coverage

`logs/coverage.json` lists these pairs as `untaken`. Each is a gap a further path could fill; none needs a real agent or outside system, and the paths' stage gave no reason.

| pair | why |
| --- | --- |
| `PurchaseRequest/FillIn:rejected` | no path has the requester decline the first form |
| `PurchaseRequest/ManagerReview:rejected` | no path has the manager reject |
| `PurchaseRequest/EditRequest:rejected` | no path has the requester decline the edit |
| `PurchaseRequest/FinanceReview:rejected` | no path has finance reject |

Untested too: the check's `unproved` note counts 9 of 18 pairs that no path's trace takes. Besides the four above, they are the re-asks `FillIn:reask`, `ManagerReview:reask`, `EditRequest:reask`, `FinanceReview:reask` and `Order:reask` (an answer that does not satisfy the form's conditions). So the manager's and finance's rejections, the most ordinary way a request ends `rejected`, have not been run.

## Library

Tables only: 6 table leaves, 13 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 11 | 0 | 1 | none | none |

## Departures

None: the tables express the whole source.

## Next step

None for agents: the library has no agent states.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/build.txt`
- `logs/check/exit.txt`
- `logs/check/happy.trace.json`
- `logs/check/happy.txt`
- `logs/check/order-declined.trace.json`
- `logs/check/order-declined.txt`
- `logs/check/paths-needed.json`
- `logs/check/routes.json`
- `logs/check/run.txt`
- `logs/check/same-question.trace.json`
- `logs/check/same-question.txt`
- `logs/check/summary.txt`
- `logs/check/validate.txt`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`
- `paths/happy.json`
- `paths/order-declined.json`
- `paths/same-question.json`
- `processes/PurchaseRequest/process.fsm.json`
- `processes/PurchaseRequest/process.json`
- `processes/cases.json`
