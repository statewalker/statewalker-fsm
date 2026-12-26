# RESULT

## Check

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       lower-threshold (ordered)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       ordered-at-threshold (ordered)
PASS       ordered-with-finance (ordered)
PASS       question-missing (ordered)
PASS       requester-declines-answering (rejected)
PASS       requester-declines-filling (rejected)
PASS       requester-declines-ordering (rejected)
PASS       same-question (rejected)
PASS       sendback-once (ordered)
PASS       sendback-twice (ordered)
```

All 14 paths passed (verified), and `MAPPING.md` lints clean. The mapping of the source to the chart is in `MAPPING.md`; the process is in `processes/PurchaseRequest/process.json` and `processes/PurchaseRequest/process.fsm.json`.

## Paths

| path | file | end | route |
| --- | --- | --- | --- |
| `finance-declines` | `paths/finance-declines.json` | `rejected` | FillRequest:filled, ReviewRequest:approved, CheckAmount:financeRequired, ReviewFinance:declined, CloseRejected:rejected |
| `finance-rejects` | `paths/finance-rejects.json` | `rejected` | FillRequest:filled, ReviewRequest:approved, CheckAmount:financeRequired, ReviewFinance:rejected, CloseRejected:rejected |
| `lower-threshold` | `paths/lower-threshold.json` | `ordered` | FillRequest:filled, ReviewRequest:approved, CheckAmount:financeRequired, ReviewFinance:approved, OrderRequest:ordered |
| `manager-declines` | `paths/manager-declines.json` | `rejected` | FillRequest:filled, ReviewRequest:declined, CloseRejected:rejected |
| `manager-rejects` | `paths/manager-rejects.json` | `rejected` | FillRequest:filled, ReviewRequest:rejected, CloseRejected:rejected |
| `ordered-at-threshold` | `paths/ordered-at-threshold.json` | `ordered` | FillRequest:filled, ReviewRequest:approved, CheckAmount:financeNotRequired, OrderRequest:ordered |
| `ordered-with-finance` | `paths/ordered-with-finance.json` | `ordered` | FillRequest:filled, ReviewRequest:approved, CheckAmount:financeRequired, ReviewFinance:approved, OrderRequest:ordered |
| `question-missing` | `paths/question-missing.json` | `ordered` | FillRequest:filled, ReviewRequest:questionMissing, ReviewRequest:sentBack, AnswerQuestion:answered, ReviewRequest:approved, CheckAmount:financeNotRequired, OrderRequest:ordered |
| `requester-declines-answering` | `paths/requester-declines-answering.json` | `rejected` | FillRequest:filled, ReviewRequest:sentBack, AnswerQuestion:declined, CloseRejected:rejected |
| `requester-declines-filling` | `paths/requester-declines-filling.json` | `rejected` | FillRequest:declined, CloseRejected:rejected |
| `requester-declines-ordering` | `paths/requester-declines-ordering.json` | `rejected` | FillRequest:filled, ReviewRequest:approved, CheckAmount:financeNotRequired, OrderRequest:declined, CloseRejected:rejected |
| `same-question` | `paths/same-question.json` | `rejected` | FillRequest:filled, ReviewRequest:sentBack, AnswerQuestion:answered, ReviewRequest:rejected, CloseRejected:rejected |
| `sendback-once` | `paths/sendback-once.json` | `ordered` | FillRequest:filled, ReviewRequest:sentBack, AnswerQuestion:answered, ReviewRequest:approved, CheckAmount:financeRequired, ReviewFinance:approved, OrderRequest:ordered |
| `sendback-twice` | `paths/sendback-twice.json` | `ordered` | FillRequest:filled, ReviewRequest:sentBack, AnswerQuestion:answered, ReviewRequest:approved, CheckAmount:financeNotRequired, OrderRequest:ordered |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who places the order and records the order number? The source says only "whoever orders". | The requester. The text deliberately names no role ("whoever orders records the order number"), so this is a choice, not a rule: the requester knows exactly what is needed, the approvals are already done by then, and it adds no new role to the process. Whoever places the order must be the one who records the order number. | assume | expert |
| `states:decline-after:OrderRequest` | How does an approved request end when the person who orders declines to order it? | rejected: the same end as a refusal by the manager or the finance team. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" is not limited to the manager and finance, so an approved request that is declined at ordering ends as rejected; there is no separate notOrdered end. The text does not describe declining at the ordering step, so nothing more than this is needed for it. | fact | expert |
| `gap:decline-after-approval:OrderRequest` | How does an approved request end when the person who orders declines to order it? | rejected: the same end as a refusal by the manager or the finance team. The text allows only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" is not limited to the manager and finance, so an approved request that is declined at ordering ends as rejected; there is no separate notOrdered end. The text does not describe declining at the ordering step, so nothing more than this is needed for it. | fact | expert |

`gap:decline-after-approval:OrderRequest` was merged with `states:decline-after:OrderRequest`: it is the same question and answer.

No question is left open.

### Assumptions

- `cast:who-orders`: the requester places the order and records its number. The source says only "whoever orders", so this is a choice: the requester knows exactly what is needed, the approvals are done by then, and no new role is added.

## Outside resources

None, so there are no fakes. The order is placed outside the run, which only records the order number.

## Ambiguities and decisions

- "whoever orders": the requester (assumption above).
- Declining at the ordering step, which the source does not describe: the request ends `rejected` ("anyone rejects it"); there is no separate end.
- Declining at any other step: also ends `rejected`, with `rejection` naming who. The question above was asked only about ordering; applying it to the other steps is a modelling choice.
- A send-back without a question: the review is asked again (`questionMissing`). The source says sending back comes "with a question".
- The source states no limit on send-backs: the loop has no bound.
- Filling in and editing require a non-blank item and reason and an amount above 0; ordering requires a non-blank order number. The amount above 0 is stricter than the source's wording.
- "above 1000 euros": exactly 1000 does not need finance approval. The threshold is the parameter `financeThresholdEur`, default 1000.

## Coverage

`logs/coverage.json` lists no untaken `state:event` pair: every route of the chart is taken by at least one path.

Untested:

- Blank or non-positive form values and a blank order number: no event of the chart stands for them, so the coverage says nothing about them.
- Behaviour with real people and forms: the paths are scripted runs.

## Code

From `logs/code-size.json`:

| process | table leaves | rules | `${}` | `spawn` | `write` | lines of code |
| --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 7 | 17 | 12 | 0 | 0 | 0 |

There are no triggers, handlers or coded stand-ins, and no residue.

## Next step

None for agents: the process has no agent states and no `real-*` path.
