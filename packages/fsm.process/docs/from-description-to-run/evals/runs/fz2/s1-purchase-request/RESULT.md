# RESULT

`PurchaseRequest` takes a purchase request from the requester's form, through the approvals its amount needs, to its order or its rejection.

## Check

Every path passed (`verified` is true): 13 of 13, with scripted answers. `logs/check/summary.txt`:

```text
MAPPING.md: missing or empty
MAPPING.md lacks: PurchaseRequest/PurchaseRequest PurchaseRequest/FillIn PurchaseRequest/filledIn PurchaseRequest/declined PurchaseRequest/ManagerReview PurchaseRequest/approved PurchaseRequest/sendBack PurchaseRequest/rejected PurchaseRequest/AnswerQuestion PurchaseRequest/edited PurchaseRequest/CheckAmount PurchaseRequest/aboveLimit PurchaseRequest/withinLimit PurchaseRequest/FinanceReview PurchaseRequest/Order PurchaseRequest/ordered PurchaseRequest/Rejected
MAPPING.md Goals: `PurchaseRequest` can end on `ordered`, `rejected`, which Goals does not name: name each, backticked, beside the outcome fact true there (SKILL step 3)
PASS       answer-declined (rejected)
PASS       custom-limit (ordered)
PASS       finance-approves (ordered)
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       orderer-declines (rejected)
PASS       requester-declines (rejected)
PASS       same-question (rejected)
PASS       sendback-once (ordered)
PASS       sendback-twice (ordered)
PASS       within-limit (ordered)
```

The `MAPPING.md` lines at its top date from before that file was written. The lint has been run again since: its result is in `logs/mapping.txt`.

## Paths

| path | what it shows | end |
| --- | --- | --- |
| `within-limit` | 1000 euros exactly: no finance review | `ordered` |
| `finance-approves` | 1001 euros: manager, then finance | `ordered` |
| `custom-limit` | limit set to 500, amount 600: finance reviews | `ordered` |
| `sendback-once` | one question; the edit raises the amount above the limit | `ordered` |
| `sendback-twice` | two questions; the edit brings the amount within the limit | `ordered` |
| `same-question` | the same question twice, then the manager rejects | `rejected` |
| `manager-rejects` | the manager rejects | `rejected` |
| `finance-rejects` | finance rejects after the manager approved | `rejected` |
| `requester-declines` | the requester declines the first form | `rejected` |
| `answer-declined` | the requester declines to answer the question | `rejected` |
| `manager-declines` | the manager declines the form | `rejected` |
| `finance-declines` | finance declines the form | `rejected` |
| `orderer-declines` | the orderer declines after approval | `rejected` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders? (The question's own text is not kept in the model; this is taken from its id and answer.) | A separate orderer (purchasing), who places the order and records the order number. | assume | expert |

No question is left open.

## Assumptions

- **A separate orderer** (`cast:who-orders`). The source says only "whoever orders records the order number". A role of its own keeps ordering apart from requesting and approving, and anyone can be given it. To confirm with the source's owner.

## Ambiguities and decisions

These were settled while building the chart; nobody was asked.

| ambiguity | decision |
| --- | --- |
| The source does not say what happens when a person declines a form | It ends as `rejected`, `rejectedBy` naming the role. So a requester who withdraws, or an orderer who cannot order, also shows as rejected |
| No limit on how often a request is sent back | Unbounded; rejecting or declining stops it |
| A manager may send back without writing a question | Accepted; the requester sees a fixed text asking them to check the item, the reason and the amount |
| Whether 1000 euros may change | It is the parameter `financeThreshold`, default 1000; exactly the limit needs no finance review |
| Which amount counts after an edit | The edited one, read after the manager's approval |

## Outside resources

None in the source, so no fakes. The order is placed outside the process.

## Untested and limits

- Every event of the chart is taken by at least one path. Not taken: sending back with no question, and the orderer declining after a finance approval.
- An order number, item or reason of spaces only passes the forms. An order number of spaces would end `ordered` with an empty `orderNumber`.
- A rejection keeps who rejected, not why: the comment finance may write is not stored in a variable, and no step tells the requester the outcome.
- Nothing checks that the manager is the requester's own, or that the approvers are different people.
- No real person has filled in the forms: the answers were scripted. No state runs an agent, so no real agent ran either.

## Next step

A run with the real agent: `check.sh <work> claude real-<path>`, after copying a path such as `paths/sendback-once.json` to `paths/real-sendback-once.json`. As no state here runs an agent, it would exercise the same steps as the scripted run; a trial with real people on the forms would tell more.
