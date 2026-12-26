# RESULT

`processes/PurchaseRequest` models the source as one process with five states: `FillRequest`, `ManagerReview`, `CheckAmount`, `FinanceReview`, `PlaceOrder`. It ends on `ordered` or `rejected`; `status` says who stopped a rejected request. Every state is an events table: no code, no agents, no children.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | `valid: PurchaseRequest`, no warnings (exit 0) |
| `check.sh --mapping` | `MAPPING.md: ok` |
| `check.sh --routes` | `routes: ok` (15 state and event pairs, 7 covering routes) |
| `check.sh --cases` | `cases: ok` (5 table leaves, 278 cases, 10 of them from `processes/cases.json`) |
| `check.sh --paths-needed` | 4 `NEEDED` lines (`item`, `why`, `amount`, `question`), expected: this library has no path files |

Runs: `validate` 3 times by hand; the layers 3 times; the mapping lint 3 times. The full `check.sh` was not run, because there are no path files, so there is no `logs/check/summary.txt` from this session.

Five scratch runs on the real engine, with scripted answers (`.scratch/*.json`, not part of the library), ended as expected:

| run | route in short | end, `status` |
| --- | --- | --- |
| `loop` | blank answer asked again, send-back without a question asked again, question, edit to 1000.50, manager, finance, order | `ordered`, `ordered` |
| `small` | exactly 1000 euros, no finance, the orderer declines | `rejected`, `cancelled` |
| `finrej` | 5000 euros, finance rejects | `rejected`, `rejectedByFinance` |
| `mgrrej` | the manager rejects | `rejected`, `rejectedByManager` |
| `withdraw` | sent back, then the requester declines | `rejected`, `withdrawn` |

They found one defect the layers and `validate` had passed: the request form's defaults read variables that are unset on the first visit, which failed every run at its start. It is fixed.

## Outside resources

None that the process touches, so no fakes. The order is placed by a person outside the process, who records its number. `fixtures/` holds only `smoke-params.json`.

## Ambiguities and decisions

| point | decision |
| --- | --- |
| The requester gives up (the source does not say) | Declining the form ends the request on `rejected`, `status` `withdrawn`: the source has only one end without an order |
| The approved request cannot be ordered (the source does not say) | Declining the order form ends it on `rejected`, `status` `cancelled` |
| An approver declines the form | Counts as their rejection |
| "above 1000 euros" | Strictly above: 1000 goes straight to the order, 1000.01 goes to finance. The limit is the parameter `financeThreshold`, 1000 by default |
| The amount changes when the requester edits | The manager reviews again, and the check for finance uses the last amount |
| Number of times a request can be sent back | No limit: the source gives none |
| "answers the question by editing the request" | There is no separate answer field. A request resubmitted unchanged is accepted, and the manager sees the question beside it and decides |
| Sending back without a question | Not accepted: the manager is asked for the question |
| "whoever orders" | Role `orderer` (assumed) |
| Amount | Any number of at least 0.01 euros, cents allowed |

## Limits

- The forms are addressed to roles (`requester`, `manager`, `finance`, `orderer`). The application running the process decides who holds each one, including which manager is "their manager"; the process does not check that these are different people.
- Nobody is notified when a request is rejected, and a manager's rejection has no reason field: the source asks for neither. `status` holds the result.

## Departures

None: tables express every rule.

## Real agent

none: no agent states. Next step: a person tries the route `FillRequest`, `ManagerReview` (sent back), `FillRequest`, `ManagerReview`, `FinanceReview`, `PlaceOrder` with real forms.

## Questions

None asked: the open points above follow the source's two ends or ordinary practice.

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillRequest: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ManagerReview: asks managerReview
  Person-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: PlaceOrder: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ManagerReview —sentBack→ FillRequest
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: PurchaseRequest

## layers (check.sh --routes --cases --paths-needed)
routes: ok (PurchaseRequest 15 pairs, 7 covering routes; 2 ms)
cases: ok (5 table leaves, 278 cases, 10 from cases.json; 37 ms)
  paths-needed: 4 crossings, 0 covered, 4 no path checks; keep 0 of 0 paths: 
  NEEDED      PurchaseRequest: var item (FillRequest → ManagerReview, FinanceReview, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var why (FillRequest → ManagerReview, FinanceReview, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var amount (FillRequest → ManagerReview, CheckAmount, FinanceReview, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var question (ManagerReview → FillRequest): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
flow: ok (13 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: PurchaseRequest, 5 steps to ordered, 4 answers (fixtures/smoke-params.json)
PASS       smoke (ordered)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
