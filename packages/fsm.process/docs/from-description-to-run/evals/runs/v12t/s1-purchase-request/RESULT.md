# RESULT

`PurchaseRequest` is formalized as a process library in `processes/PurchaseRequest/`. **The static check found no error** (`verified`): 0 errors, 0 warnings. One generated path could not be made (see Contested checks).

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 1175 cases; 6 reads checked)
  time: validate 28 ms, reach 2 ms, triggers 82 ms, dataflow 3 ms, paths 13307 ms; total 13521 ms (engine load 98 ms)
paths: 11 generated for PurchaseRequest (11 pass, 0 fail), 1 not generated; ends 2/2, decision branches 13/13
  PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-2.json  loop AnswerQuestion:edited ManagerReview:sentBack (ordered, 6 steps, 5 answers)
  PASS paths/gen-ordered-3.json  loop FillIn:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-5.json  loop AnswerQuestion:reask (ordered, 7 steps, 6 answers)
  PASS paths/gen-ordered-6.json  loop Order:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-rejected-2.json  branch FillIn:rejected (rejected, 1 steps, 1 answers)
  PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-4.json  branch AnswerQuestion:rejected (rejected, 3 steps, 3 answers)
  PASS paths/gen-rejected-5.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)
```

The check's summary has no smoke line; the generated paths are its run evidence.

## Contested checks

Left for the owner to judge:

- stage `Verify`, check `not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)`: the path generator could not make this path: its route is proved statically only.

## Verification

From `logs/check/summary.txt`:

```
static: ok, 0 warning(s) (1 processes, 7/7 states reached, 2 ends witnessed; 6 table leaves, 1175 cases; 6 reads checked)
paths: 11 generated for PurchaseRequest (11 pass, 0 fail), 1 not generated; ends 2/2, decision branches 13/13
  PASS paths/gen-rejected-1.json  end rejected (rejected, 4 steps, 3 answers)
  PASS paths/gen-ordered-1.json  end ordered (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-2.json  loop AnswerQuestion:edited ManagerReview:sentBack (ordered, 6 steps, 5 answers)
  PASS paths/gen-ordered-3.json  loop FillIn:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-4.json  loop ManagerReview:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-ordered-5.json  loop AnswerQuestion:reask (ordered, 7 steps, 6 answers)
  PASS paths/gen-ordered-6.json  loop Order:reask (ordered, 5 steps, 4 answers)
  PASS paths/gen-rejected-2.json  branch FillIn:rejected (rejected, 1 steps, 1 answers)
  PASS paths/gen-rejected-3.json  branch ManagerReview:rejected (rejected, 2 steps, 2 answers)
  PASS paths/gen-rejected-4.json  branch AnswerQuestion:rejected (rejected, 3 steps, 3 answers)
  PASS paths/gen-rejected-5.json  branch Order:rejected (rejected, 4 steps, 3 answers)
  not generated loop FinanceReview:reask (PurchaseRequest/FinanceReview: no answer its form schema allows takes reask)
```

What this proves:

- every state (7/7) and both ends are reachable from the start, each with a witness;
- every trigger is deterministic and able to produce the events its transitions need;
- every read is written on the way in;
- each generated path ran to its end (11 pass, 0 fail). No path was written by an agent.

Unproved: the `FinanceReview` re-ask loop has no generated run. No run with real people has been made.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who places the order and records the order number? | A separate orderer (e.g. purchasing), a person. The text says only "whoever orders records the order number", so it names no role; I would accept a separate orderer because it does not tie ordering to the requester or to finance, which the text never does. The same person places the order and records its number. | assume | expert |
| `states:decline-after:Order` | When a request has all its approvals but the person ordering declines to order it, how does the request end? | Rejected, the same end as a refusal by the manager or finance. The text gives only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" includes the person ordering, so no separate end is needed. | fact | expert |
| `states:condition:AnswerQuestion` | May the requester give a sent-back request to the manager again without changing it? | No, the request must differ from the one that was sent back. The text says the requester "answers the question by editing the request, and then it goes back to the manager": the edit is the answer, so an unchanged request leaves the manager's question unanswered. Any edit is enough; the manager judges whether it answers the question. | fact | expert |

No question is left open.

### Assumptions

- `cast:who-orders`: a separate orderer, a person, places the order and records its number. Reason: the text says only "whoever orders records the order number" and names no role, and a separate orderer ties ordering to neither the requester nor finance.

## Outside resources

None, so there is no fake.

## Ambiguities and decisions

- **Who orders** ("whoever orders"): a separate `orderer` role (assumed, above).
- **An approved request the orderer will not order**: it ends `rejected`, since the source gives two ends and says "anyone" rejects.
- **Resending a sent-back request unchanged**: not allowed; `AnswerQuestion` asks again. Any edit is enough. This answer differs from the recommended one.
- **Declining a form** (the source does not mention it): a decline by the requester, manager, finance team or orderer ends `rejected`. Only the orderer's case was asked; the others are the model's reading of "when anyone rejects it".
- **"Above 1000 euros"**: read strictly; exactly 1000 does not go to finance. The threshold is the parameter `financeThresholdEur`, default 1000.
- **Limit on send-backs**: the source names none, so the loop is unbounded.

## Sequence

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
  Note over PurchaseRequest: again: AnswerQuestion —edited→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

The diagram's note `again: FinanceReview —approved→ Order` is the tool's output, shown unchanged; in the table `Order` does not lead back to `FinanceReview`.

## Library

Tables only: 6 table leaves, 13 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 10 | 0 | 0 | none | none |

## Departures

None: the tables express the whole source.

## Next step

None: the library has no agent states.
