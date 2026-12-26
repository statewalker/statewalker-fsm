# RESULT

**The static check counts 1 error and no path was run.** The run's `verified` variable is `true`, but the summary below is not clean. The one error is the strict data-scope rule D5 on `FinanceApproval`, which the earlier stages left as advisory for the owner (see Contested checks). Because `validate --strict` fails on it, no smoke or generated path was run.

## Files

- `MAPPING.md`
- `RESULT.md`
- `processes/PurchaseRequest/process.fsm.json`
- `processes/PurchaseRequest/process.json`
- `logs/chart-texts.json`
- `logs/check/exit.txt`
- `logs/check/run.txt`
- `logs/check/static.json`
- `logs/check/static.txt`
- `logs/check/summary.txt`
- `logs/coverage.json`
- `logs/layers.txt`
- `logs/mapping.txt`
- `logs/merge.json`
- `logs/residue.json`
- `logs/size.json`
- `logs/validate.txt`

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: 1 error(s), 0 warning(s) (1 processes, 8/8 states reached, 2 ends witnessed; 6 table leaves, 363 cases; 16 reads checked)
  time: validate 31 ms, reach 4 ms, triggers 49 ms, dataflow 4 ms; total 222 ms (engine load 134 ms)
  errors: 1 VALID D5 (strict)
ERROR VALID D5 (strict)   PurchaseRequest/FinanceApproval: "FinanceApproval" groups states that share no cell (5 cross it): ungroup them, or group the states that share data
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

It has no smoke line. It reports no timeout, and no stage failed.

## Contested checks

| stage | check | reason |
| --- | --- | --- |
| Validate | `data scope: warning D5 PurchaseRequest PurchaseRequest/FinanceApproval: "FinanceApproval" groups states that share no cell (5 cross it): ungroup them, or group the states that share data (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)` | a data-scope warning (validate --strict): advisory, left for the owner |
| Verify | `ERROR VALID D5 (strict) PurchaseRequest/FinanceApproval: "FinanceApproval" groups states that share no cell (5 cross it): ungroup them, or group the states that share data` | a data-scope warning (validate --strict): advisory, left for the owner |
| Verify | `paths: not generated (validate --strict fails: check.sh would not run the paths)` | the path generator could not make this path: its route is proved statically only |

To clear the error, ungroup `FinanceApproval` (`AmountCheck` and `FinanceReview`) or group states that share data, then run the check again so the paths are generated.

## Verification

```
static: 1 error(s), 0 warning(s) (1 processes, 8/8 states reached, 2 ends witnessed; 6 table leaves, 363 cases; 16 reads checked)
ERROR VALID D5 (strict)   PurchaseRequest/FinanceApproval: "FinanceApproval" groups states that share no cell (5 cross it): ungroup them, or group the states that share data
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

The static check shows every state and end reachable from the start (8/8 states, 2 ends witnessed), and reports no error about triggers or reads: every trigger is deterministic and able to produce the events its transitions need, and every read is written on the way in. The only error is the D5 grouping rule above. No path was generated or run, so nothing here shows a run reaching an end when executed, neither `ordered` nor `rejected`, by any branch or loop. No path was written by an agent.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | a separate orderer (purchasing / office staff). The text only says "whoever orders records the order number" and names no one; I would accept a separate orderer because that wording points to a role distinct from the requester, manager and finance named elsewhere, and keeping ordering apart from asking and approving is common practice. | assume | expert |
| `states:decline-after:Order` | When whoever orders declines to order a request that was already approved, how does the request end? | rejected: the same end as a refusal by the manager or finance. The text gives only two ends: "A request ends when it is ordered or when anyone rejects it." The text describes no refusal at the ordering step, but if whoever orders does decline, "anyone" covers them, so no third end is needed. | fact | expert |

No question is left open.

### Assumptions

- `cast:who-orders`: a separate orderer orders and records the number. Reason: the source says only "whoever orders records the order number" and names no one; that wording points to a role distinct from requester, manager and finance, and keeping ordering apart from asking and approving is common practice.

## Outside resources

None: the source names no outside system, so there is no fake.

## Ambiguities and decisions

- Who orders is not named: a separate `orderer` role (assumed).
- A refusal at the ordering step is not described: it ends `rejected`, because the source says "when anyone rejects it".
- Declining a form is not described: a decline by the requester, manager, finance team or orderer ends `rejected`, with the role recorded in `rejectedBy`.
- No bound is given for sending a request back: the loop is unbounded.
- "above 1000 euros" is read strictly: 1000 itself does not need finance. The threshold is the parameter `financeThresholdEur`.

## Sequence

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor role_requester as requester
  actor role_manager as manager
  actor role_finance_team as finance team
  actor role_orderer as orderer
  PurchaseRequest->>role_requester: FillRequest: asks fillRequest
  role_requester-->>PurchaseRequest: answers fillRequest
  PurchaseRequest->>role_manager: ManagerReview: asks managerReview
  role_manager-->>PurchaseRequest: answers managerReview
  Note over PurchaseRequest: FinanceApproval
  PurchaseRequest->>role_finance_team: FinanceReview: asks financeReview
  role_finance_team-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>role_requester: AnswerQuestion: asks answerQuestion
  role_requester-->>PurchaseRequest: answers answerQuestion
  PurchaseRequest->>role_orderer: Order: asks order
  role_orderer-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: FinanceApproval —approved→ Order
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ManagerReview
```

## Library

Tables only: 6 table leaves, 13 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 9 | 0 | 1 | none (`byTier` is empty) | none (`byEffort` is empty) |

## Departures

None: the tables express the whole source.

## Next step

No agent states are listed, so no run with real agents is called for. The open item is the D5 error and the paths it blocked.
