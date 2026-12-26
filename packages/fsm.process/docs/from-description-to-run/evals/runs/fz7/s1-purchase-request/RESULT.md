# RESULT

Every path passed (`verified` is true). The mapping of the source to the process is in `MAPPING.md`.

## Files

- `MAPPING.md`, `RESULT.md`
- `processes/PurchaseRequest/process.fsm.json`, `processes/PurchaseRequest/process.json`
- `paths/blank-answers.json`, `paths/decline-fill-in.json`, `paths/decline-order.json`, `paths/finance-rejects.json`, `paths/manager-rejects.json`, `paths/repeat-question.json`
- `logs/check/summary.txt`, `logs/check/exit.txt`
- `logs/check/blank-answers.trace.json`, `logs/check/decline-fill-in.trace.json`, `logs/check/decline-order.trace.json`, `logs/check/finance-rejects.trace.json`, `logs/check/manager-rejects.trace.json`, `logs/check/repeat-question.trace.json`
- `logs/chart-texts.json`, `logs/code-size.json`, `logs/coverage.json`, `logs/residue.json`, `logs/validate.txt`, `logs/mapping.txt`

There is no `fixtures/` folder, because the process uses no outside system.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       blank-answers (ordered)
PASS       decline-fill-in (rejected)
PASS       decline-order (rejected)
PASS       finance-rejects (rejected)
PASS       manager-rejects (rejected)
PASS       repeat-question (ordered)
```

## Paths

| path | end |
| --- | --- |
| `blank-answers` | `ordered` |
| `decline-fill-in` | `rejected` |
| `decline-order` | `rejected` |
| `finance-rejects` | `rejected` |
| `manager-rejects` | `rejected` |
| `repeat-question` | `ordered` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | The requester. The text says only "whoever orders records the order number" and names no purchasing role, so I would accept the requester: they know exactly what is needed, the approvals are already given, and no new role has to be added. | assume | expert |
| `states:decline-after:Order` | When whoever orders declines to order a request that has all its approvals, how does the request end? | rejected: the same end as a refusal by the manager or finance. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" includes whoever orders, so declining to order is a rejection, and no separate notOrdered end is needed. | fact | expert |
| `states:condition:AnswerQuestion` | The requester "answers the question by editing the request". May they send it back to the manager without changing anything? | Yes: whatever the requester submits goes back to the manager, who judges it. The text expects the answer to be given "by editing the request", but states no check that something changed; the manager can send it back again or reject it if the question is still unanswered, so no blocking rule is needed. | assume | expert |
| `gap:decline-after-approval:Order` | When whoever orders declines to order a request that has all its approvals, how does the request end? | rejected: the same end as a refusal by the manager or finance. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" includes whoever orders, so declining to order is a rejection, and no separate notOrdered end is needed. | fact | expert |

`gap:decline-after-approval:Order` is the same question as `states:decline-after:Order`, merged with it.

No question is left open.

### Assumptions

- `cast:who-orders`: the requester orders and records the number. Reason: the source says only "whoever orders" and names no purchasing role; the requester knows what is needed, and no new role has to be added.
- `states:condition:AnswerQuestion`: an unchanged request may be resubmitted. Reason: the source states no check that something changed, and the manager can send it back again or reject it.

## Outside resources

None, so there are no fakes.

## Ambiguities and decisions

| ambiguity | decision |
| --- | --- |
| who "whoever orders" is | the requester (assumption above) |
| how a request with all approvals ends if the orderer declines | `rejected`: the source allows only two ends |
| whether answering a question requires a change | no (assumption above) |
| what declining a form means at the other steps | it ends `rejected`, read from "when anyone rejects it"; this was a modelling choice, with no separate question in `model/answers.json` for filling in, answering or the two reviews |
| blank answers | what and why, the manager's question on a send-back, and the order number may not be blank; the step asks again. The source states no such rule |

## Coverage

| untaken | why |
| --- | --- |
| `PurchaseRequest/AnswerQuestion:rejected` | a gap to fill: no path has the requester decline to answer the manager's question. A scripted requester can do this, so it needs no real agent or outside system |

`logs/coverage.json` also lists no `FinanceReview` re-ask among the pairs any path took, so finance giving no valid decision is untested.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) | lines of code left (triggers, handlers, coded stand-ins) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 9 | 0 | 0 | none | none | 0 (0, 0, 0) |

No code is left, so there is no residue to explain.

## Next step

None for agents: the process has no agent state and no `real-*` path.
