# RESULT

## Check

Every path passed (`verified` is true): 15 of 15.

```
MAPPING.md: ok
PASS       blank-answers (ordered)
PASS       edit-declined (rejected)
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       order-at-threshold (ordered)
PASS       order-declined (rejected)
PASS       order-with-finance (ordered)
PASS       request-declined (rejected)
PASS       same-question (ordered)
PASS       sendback-once (ordered)
PASS       sendback-then-rejected (rejected)
PASS       sendback-twice (ordered)
PASS       threshold-parameter (ordered)
```

## Paths

| path | end |
| --- | --- |
| `blank-answers` | `ordered` |
| `edit-declined` | `rejected` |
| `finance-declines` | `rejected` |
| `finance-rejects` | `rejected` |
| `manager-declines` | `rejected` |
| `manager-rejects` | `rejected` |
| `order-at-threshold` | `ordered` |
| `order-declined` | `rejected` |
| `order-with-finance` | `ordered` |
| `request-declined` | `rejected` |
| `same-question` | `ordered` |
| `sendback-once` | `ordered` |
| `sendback-then-rejected` | `rejected` |
| `sendback-twice` | `ordered` |
| `threshold-parameter` | `ordered` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? | The requester. The text says only "whoever orders records the order number" and names no one, so this is a choice, not a stated rule. The requester knows exactly what is needed, and this adds no role the text does not mention. Whoever places the order must be the one who records the order number. | assume | expert |

No question is left open.

## Assumptions

- The requester orders an approved request and records the order number. The source says only "whoever orders records the order number" and names no one. The requester knows what is needed, and this adds no role the source does not mention.

## Outside resources

None, so no fake was needed.

## Ambiguities and decisions

- Who orders: the requester (the assumption above).
- Declining a form: the source says a request ends when it is ordered or when anyone rejects it, and says nothing about an actor declining. The model treats a decline as a rejection (`rejected`, with `rejectedBy`). This includes declining at `Order`, so an approved request can still end `rejected`. This was not asked as a question; confirm it.
- "Above 1000 euros": exactly 1000 does not need finance. The threshold is the parameter `financeThresholdEur`, default 1000.
- Blank fields, a send-back with no question and a blank order number are re-asked. The source does not say what happens then.
- The source limits neither the send-back loop nor the re-asks, and the model sets no bound.

## Untested

This report was written without opening the path files, so route coverage is judged from path names and ends only. Which re-ask routes (`incomplete` in `FillRequest` and `AnswerQuestion`, `questionMissing`, `numberMissing`) the paths take is not confirmed here.

- No state has run with a real actor or agent in this check's record. The process has no agent work: its steps are people's steps, decisions and checks.
- Very long runs of the send-back loop: the path names go up to two send-backs (`sendback-twice`).

## Next step

Run a path with the real agent: `check.sh <work> claude real-<path>`, for example `real-sendback-then-rejected`.
