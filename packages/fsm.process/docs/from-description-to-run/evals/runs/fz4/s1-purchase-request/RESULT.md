# RESULT

The purchase request process is built as one process, `PurchaseRequest`, and every path passed (`verified`: true). `logs/coverage.json` recorded no paths, so route coverage is **not measured** (see Coverage).

## Check

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       blank-answers (ordered)
PASS       edit-declined (rejected)
PASS       finance-declines (rejected)
PASS       finance-ordered (ordered)
PASS       finance-rejects (rejected)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       orderer-declines (rejected)
PASS       requester-declines (rejected)
PASS       same-question (rejected)
PASS       sendback-once (ordered)
PASS       sendback-twice (ordered)
PASS       small-ordered (ordered)
PASS       threshold-exact (ordered)
PASS       threshold-lowered (ordered)
```

## Paths

| path | end |
| --- | --- |
| `paths/blank-answers.json` | `ordered` |
| `paths/edit-declined.json` | `rejected` |
| `paths/finance-declines.json` | `rejected` |
| `paths/finance-ordered.json` | `ordered` |
| `paths/finance-rejects.json` | `rejected` |
| `paths/manager-declines.json` | `rejected` |
| `paths/manager-rejects.json` | `rejected` |
| `paths/orderer-declines.json` | `rejected` |
| `paths/requester-declines.json` | `rejected` |
| `paths/same-question.json` | `rejected` |
| `paths/sendback-once.json` | `ordered` |
| `paths/sendback-twice.json` | `ordered` |
| `paths/small-ordered.json` | `ordered` |
| `paths/threshold-exact.json` | `ordered` |
| `paths/threshold-lowered.json` | `ordered` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-orders` | Who orders an approved request and records the order number? The source says only "whoever orders". | A separate purchasing role. The text says only "whoever orders records the order number" and names no one, so treating the orderer as its own role keeps that open: any person can be given the role, and the process does not wrongly tie ordering to the requester, the manager or finance. The role only places the order and records the order number; it does not approve or reject. | assume | expert |

No question is left open.

**Assumption of the result:** the orderer is a separate role. Reason: the source names no one, so a separate role lets any person be given it, without tying ordering to the requester, the manager or finance.

## Outside resources and ambiguities

There are no outside resources, so there are no fakes. The order itself is placed outside the process; the process only records its number.

| ambiguity of the source | decision |
| --- | --- |
| "whoever orders" names no one | a separate `orderer` role (assumed, above) |
| nothing about someone declining to answer a form | ends `rejected`, with `status` naming who declined; this includes the orderer, after approval |
| no limit on send-backs | the loop is unbounded |
| blank item or reason, send-back without a question, blank order number | the same person is asked again, with no limit other than declining |
| "above 1000 euros" | exactly 1000 needs no finance approval; the threshold is the parameter `financeThresholdEur` (default 1000) |

## Coverage

`logs/coverage.json` has an empty `paths` object and lists all 20 `state:event` pairs as `untaken`. That contradicts the 15 passing paths (an `ordered` end cannot be reached without taking some of these pairs), so the file does not show which routes are taken. The cause is not known from the files this report uses.

The last column is a guess from the path names and ends. The path files were not opened to confirm it.

| untaken, as listed (`PurchaseRequest/…`) | path expected to take it |
| --- | --- |
| `FillIn:submitted` | every path that gets past `FillIn` |
| `FillIn:incomplete` | `blank-answers` |
| `FillIn:declined` | `requester-declines` |
| `ManagerReview:approved` | `small-ordered`, `finance-ordered` |
| `ManagerReview:sendBack` | `sendback-once`, `sendback-twice` |
| `ManagerReview:questionMissing` | `blank-answers` |
| `ManagerReview:rejected` | `manager-rejects` |
| `ManagerReview:declined` | `manager-declines` |
| `EditRequest:resubmitted` | `sendback-once`, `sendback-twice` |
| `EditRequest:incomplete` | `blank-answers` |
| `EditRequest:declined` | `edit-declined` |
| `CheckAmount:financeRequired` | `finance-ordered` |
| `CheckAmount:financeNotRequired` | `small-ordered`, `threshold-exact` |
| `FinanceReview:approved` | `finance-ordered` |
| `FinanceReview:rejected` | `finance-rejects` |
| `FinanceReview:declined` | `finance-declines` |
| `Order:ordered` | every path ending `ordered` |
| `Order:numberMissing` | `blank-answers` |
| `Order:declined` | `orderer-declines` |
| `Rejected:rejected` | every path ending `rejected` |

No pair needs a real agent or an outside system. Untested: per-route coverage is unconfirmed, and the forms have only been answered by the paths' scripted answers, not by real people.

## Code

From `logs/code-size.json`:

| process | table leaves | rules | handler lines | trigger lines | coded stand-in lines |
| --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 7 | 20 | 43 | 0 | 0 |

43 lines of code are left, in `processes/PurchaseRequest/handlers/main/purchase-request.ts`. The reasons (the tables are kept in all four states):

- `ManagerReview`: form `review` must show the request being judged, plus the manager's earlier question after an edit and a note when the last answer lacked a question.
- `EditRequest`: form `request` must show the manager's question (and a note when incomplete) and open pre-filled with the request.
- `FinanceReview`: form `finance` must show the request being judged.
- `Order`: form `order` must show the request to order, with a note when the last number was blank.

## Next step

No agent step needs a real-agent run: there are no agent states and no `real-*` path. Coverage is worth re-measuring before relying on the routes.

## Files

- `MAPPING.md`
- `RESULT.md`
- `logs/chart-texts.json`
- `logs/check/summary.txt`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/residue.json`
- `logs/validate.txt`
- `paths/blank-answers.json`
- `paths/edit-declined.json`
- `paths/finance-declines.json`
- `paths/finance-ordered.json`
- `paths/finance-rejects.json`
- `paths/manager-declines.json`
- `paths/manager-rejects.json`
- `paths/orderer-declines.json`
- `paths/requester-declines.json`
- `paths/same-question.json`
- `paths/sendback-once.json`
- `paths/sendback-twice.json`
- `paths/small-ordered.json`
- `paths/threshold-exact.json`
- `paths/threshold-lowered.json`
- `processes/PurchaseRequest/handlers/main/purchase-request.ts`
- `processes/PurchaseRequest/process.fsm.json`
- `processes/PurchaseRequest/process.json`
