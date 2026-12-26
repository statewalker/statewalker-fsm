# RESULT

Every path passed (`verified` is true). One known gap: an unchanged request can be resubmitted, against the answer to `states:condition:AnswerQuestion` (see Departures).

## Files

- `MAPPING.md`, `RESULT.md`
- `processes/PurchaseRequest/process.fsm.json`, `processes/PurchaseRequest/process.json`
- `paths/happy.json`, `paths/order-declined.json`, `paths/same-question.json`
- `logs/chart-texts.json`, `logs/coverage.json`, `logs/layers.txt`, `logs/mapping.txt`, `logs/merge.json`, `logs/residue.json`, `logs/size.json`, `logs/validate.txt`
- `logs/check/build.txt`, `logs/check/exit.txt`, `logs/check/paths-needed.json`, `logs/check/routes.json`, `logs/check/run.txt`, `logs/check/summary.txt`, `logs/check/validate.txt`
- `logs/check/happy.txt`, `logs/check/happy.trace.json`, `logs/check/order-declined.txt`, `logs/check/order-declined.trace.json`, `logs/check/same-question.txt`, `logs/check/same-question.trace.json`

There is no `fixtures/` folder: the process uses no outside system.

## Check

`logs/check/summary.txt`:

```
MAPPING.md: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 351 cases, 0 from cases.json; 38 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 3 paths: same-question
PASS       happy (ordered)
PASS       order-declined (rejected)
PASS       same-question (ordered)
  unproved  PurchaseRequest: 9 of 18 pair(s) no path's trace takes, each on a covering route: FillIn:rejected, FillIn:reask, ManagerReview:rejected, ManagerReview:reask, AnswerQuestion:rejected, AnswerQuestion:reask, FinanceReview:rejected, FinanceReview:reask, Order:reask
```

## Paths

| path | end | route |
| --- | --- | --- |
| `happy` | `ordered` | submit, manager approves, above the limit, finance approves, order recorded |
| `order-declined` | `rejected` | submit, manager approves, within the limit, orderer declines |
| `same-question` | `ordered` | submit, sent back, resubmitted, manager approves, within the limit, order recorded |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | A separate orderer role (whoever does the purchasing). The text says only "whoever orders records the order number" and does not tie ordering to the requester, the manager or finance, so a role of its own keeps that open: any person can be given it. | assume | expert |
| `states:decline-after:Order` | When whoever orders declines to order a request that was already approved, how does the request end? | Rejected, the same end as a refusal by the manager or the finance team. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." It does not describe the orderer declining, but if that happens it falls under "anyone rejects it"; no separate end is needed. | fact | expert |
| `states:condition:AnswerQuestion` | May the requester send the request back to the manager without having changed anything in it? | No, the request must differ from the one sent back. The text says the requester "answers the question by editing the request, and then it goes back to the manager": the edit is the answer, so an unchanged request leaves the question unanswered. Any change to what, why or the cost is enough; the manager judges whether it answers the question. | fact | expert |

No question is left open.

**Assumption** (`cast:who-orders`): the orderer is a role of its own. The source says only "whoever orders records the order number", so a separate role leaves open who that is.

## Outside resources and ambiguities

No outside resource, so no fake. Ordering is a person's step that records a number.

| ambiguity in the source | decision |
| --- | --- |
| who orders | a separate orderer role (assumed) |
| the orderer declines an approved request | ends `rejected`, under "anyone rejects it" |
| whether an unchanged request may go back to the manager | answered "no", but the table does not enforce it (see Departures) |

## Verification layers

From `logs/layers.txt`:

- Routes: `routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)`
- Rules: `cases: ok (6 table leaves, 351 cases, 0 from cases.json; 51 ms)`
- Data-flow crossings: `paths-needed: 4 crossings, 0 covered, 4 no path checks; keep 0 of 0 paths:`

```
NEEDED      PurchaseRequest: var item (FillIn, AnswerQuestion → ManagerReview, AnswerQuestion, FinanceReview, Order): no path checks it where it is used
NEEDED      PurchaseRequest: var reason (FillIn, AnswerQuestion → ManagerReview, AnswerQuestion, FinanceReview, Order): no path checks it where it is used
NEEDED      PurchaseRequest: var amountEur (FillIn, AnswerQuestion → ManagerReview, AnswerQuestion, CheckAmount, FinanceReview, Order): no path checks it where it is used
NEEDED      PurchaseRequest: var managerQuestion (ManagerReview → AnswerQuestion): no path checks it where it is used
```

These `NEEDED` lines and `logs/check/paths-needed.json` list no paths at all, so they appear to date from before the paths were made. The later check summary above reports `paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 3 paths: same-question`.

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
  PurchaseRequest->>Person: AnswerQuestion: asks answerQuestion
  Person-->>PurchaseRequest: answers answerQuestion
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Coverage

`logs/coverage.json` lists four untaken pairs. None depends on a real agent or outside system: each is a person refusing, so each is a gap a path could fill.

| untaken | why |
| --- | --- |
| `PurchaseRequest/FillIn:rejected` | no path has the requester decline the first form |
| `PurchaseRequest/ManagerReview:rejected` | no path has the manager reject |
| `PurchaseRequest/AnswerQuestion:rejected` | no path has the requester decline when asked a question |
| `PurchaseRequest/FinanceReview:rejected` | no path has finance reject |

So no path reaches `rejected` through the manager or finance, only through the orderer. The check summary counts 9 of 18 pairs untraced: these four and five `reask` pairs (`FillIn`, `ManagerReview`, `AnswerQuestion`, `FinanceReview`, `Order`), where an unusable answer is asked for again. No path tries one.

## Library

Tables only: 6 table leaves, 13 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 10 | 0 | 0 | none | none |

## Departures

`logs/residue.json` has no entry.

That file misses one gap. The answer to `states:condition:AnswerQuestion` says a resubmitted request must differ from the one sent back. The `resubmitted` rule of `AnswerQuestion` only checks that the item and reason are not blank, so the prefilled form can be submitted unchanged and goes back to the manager. The manager can still reject it or send it back again.

## Next step

No agent state and no `real-*` path, so no run with a real agent is needed. Worth doing instead: add the unchanged-request condition to `resubmitted`, and add paths for the untaken rejections.
