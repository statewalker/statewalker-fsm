# RESULT

The process of `source.md` ("Purchase requests") is one library, `processes/PurchaseRequest`, with its account in `MAPPING.md`, its generated paths in `paths/` and the check's logs in `logs/`. The static check found no error (`verified` = true).

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 379 cases; 14 reads checked)
  time: validate 36 ms, reach 6 ms, triggers 77 ms, dataflow 5 ms, paths 15885 ms; total 16116 ms (engine load 107 ms)
paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15
  PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-2.json  loop AnswerQuestion:resubmitted ManagerReview:sentBack (ordered, 6 steps, 5 answers)
  PASS paths/gen-ordered-3.json  loop FillIn:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-5.json  loop AnswerQuestion:reask (ordered, 7 steps, 6 answers)
  PASS paths/gen-ordered-6.json  loop Order:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-rejected-2.json  branch FillIn:rejected (rejected, 1 steps, 1 answers)
  PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (declined) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-4.json  branch ManagerReview:rejected (answered) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-5.json  branch AnswerQuestion:rejected (rejected, 3 steps, 3 answers)
  PASS paths/gen-rejected-6.json  branch FinanceReview:rejected (answered) (rejected, 4 steps, 3 answers)
  PASS paths/gen-rejected-7.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)

check.sh out (default layers, every path): exit 0
validate: ok; build: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes; 3 ms)
cases: ok (6 table leaves, 379 cases, 0 from cases.json; 71 ms)
  paths-needed: 4 crossings, 4 covered, 0 no path checks; keep 1 of 13 paths: gen-ordered-5
  branches: 2 decision branches, 2 taken by a path
PASS       gen-ordered-1 (ordered)
PASS       gen-ordered-2 (ordered)
PASS       gen-ordered-3 (ordered)
PASS       gen-ordered-4 (ordered)
PASS       gen-ordered-5 (ordered)
PASS       gen-ordered-6 (ordered)
PASS       gen-rejected-1 (rejected)
PASS       gen-rejected-2 (rejected)
PASS       gen-rejected-3 (rejected)
PASS       gen-rejected-4 (rejected)
PASS       gen-rejected-5 (rejected)
PASS       gen-rejected-6 (rejected)
PASS       gen-rejected-7 (rejected)
  unproved  PurchaseRequest: 1 of 18 pair(s) no path's trace takes, each on a covering route: FinanceReview:reask
```

## Verification

From the final check, `logs/check/summary.txt`, as it stands (it holds no `ERROR` line and no `warn` line; 0 warnings):

```
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 379 cases; 14 reads checked)
paths: 13 generated for PurchaseRequest (13 pass, 0 fail), 1 not generated; ends 2/2, decision branches 15/15
  PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-2.json  loop AnswerQuestion:resubmitted ManagerReview:sentBack (ordered, 6 steps, 5 answers)
  PASS paths/gen-ordered-3.json  loop FillIn:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-5.json  loop AnswerQuestion:reask (ordered, 7 steps, 6 answers)
  PASS paths/gen-ordered-6.json  loop Order:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-rejected-2.json  branch FillIn:rejected (rejected, 1 steps, 1 answers)
  PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (declined) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-4.json  branch ManagerReview:rejected (answered) (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-5.json  branch AnswerQuestion:rejected (rejected, 3 steps, 3 answers)
  PASS paths/gen-rejected-6.json  branch FinanceReview:rejected (answered) (rejected, 4 steps, 3 answers)
  PASS paths/gen-rejected-7.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)
```

What this proves: every state and end is reachable from the start, each with a witness; every trigger is deterministic and able to produce the events its transitions need; every read is written on the way in; and each generated path was run to its end. No path was written by an agent.

What is unproved: the loop `FinanceReview:reask` has no generated path, because no answer the finance form's schema allows takes it; the summary counts it as the 1 of 18 pairs that no path's trace takes. The paths are generated inputs, not a run by real people on a real request.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Contested checks

- Stage `Verify`, check `not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)`: the path generator could not make this path; every end is proved by a passing path all the same. This is left for the owner to judge.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | A separate orderer role (for example, purchasing). The text only says "whoever orders records the order number" and names nobody, so keep it a role of its own; the same person may hold it alongside another role. | assume | expert |
| `states:decline-after:Order` | When whoever orders declines to order a request that was already approved, how does the request end? | rejected: the same end as a refusal by the manager or the finance team. The text gives only two ends: "A request ends when it is ordered or when anyone rejects it." It describes no decline at the ordering step, but if whoever orders does decline, that falls under "anyone rejects it"; no third end is needed. | fact | expert |
| `states:condition:AnswerQuestion` | May the requester send the request back to the manager without having changed anything in it? | Yes: whatever the requester resubmits goes back to the manager, who judges it. The text expects the answer to be given "by editing the request", but it states no check that something changed; the manager can send an unanswered request back again or reject it. | assume | expert |

No question is left open.

Assumptions of the result, with their reasons:

- `cast:who-orders`: a separate orderer role places the order. Reason: the source says only "whoever orders records the order number" and names nobody; the same person may also hold another role.
- `states:condition:AnswerQuestion`: the requester may resubmit without changing anything. Reason: the source states no check that something changed; the manager can send it back again or reject it.

## Outside resources and ambiguities

Outside resources: none, so there is no fake. Ordering is a person's step in which the order number is typed in.

Ambiguities of the source and the decisions taken:

- Who orders: a role of its own, `orderer` (assumed, above).
- The orderer declines an approved request: it ends `rejected`, under "when anyone rejects it" (answered as fact).
- An unchanged resubmission: it goes back to the manager (assumed, above).
- "above 1000 euros": exactly 1000 does not need finance. The threshold is the parameter `financeThresholdEur`, default 1000.
- A declined form (requester, manager or finance team) is read as a rejection and ends `rejected`.
- The source sets no limit on send-backs: the loop between manager and requester is unbounded.

## Sequence

How the process interacts, read off the definitions with no run:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillIn: asks fillIn
  role_requester-->>PurchaseRequest: answers fillIn
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>role_requester: AnswerQuestion: asks answerQuestion
  role_requester-->>PurchaseRequest: answers answerQuestion
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Library

Tables only: 6 table leaves, 13 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 10 | 0 | 0 | none | none |

## Departures

None: the tables express the whole source.

## Next step

None: the library has no agent states.

## Export check

`logs/export-check.txt`, from the three commands run on the export:

```
default: exit 0
static --paths: exit 0
mapping: exit 0
```
