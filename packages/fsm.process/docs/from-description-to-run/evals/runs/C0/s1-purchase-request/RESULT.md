# RESULT: purchase requests

The Reviewer accepted the library. The last check has no hard finding and one advisory, a generated smoke path that fails because of its own data (see Findings left). The Designer ran the check script twice, `validate --strict` included each time; both runs had 0 errors and 0 warnings.

## Processes

**`PurchaseRequest`** takes one purchase request from the requester's form, through the approvals its amount needs, to an order. It has no start parameters and spawns nothing. Every state is an events table in the chart; there is no process code, agent, prompt or stand-in.

| state | role | what it does |
| --- | --- | --- |
| `SubmitRequest` | requester | fills in what to buy, why and the cost in euros |
| `ManagerReview` | manager | approves, rejects, or sends back with a question |
| `ReviseRequest` | requester | sees the question and edits the pre-filled request, which returns to the manager |
| `CheckAmount` | (decision) | above 1000 euros to finance, otherwise to ordering |
| `FinanceReview` | finance | approves or rejects |
| `PlaceOrder` | buyer | orders, and records the order number |

Ends: `ordered`, `rejected`, and `notSubmitted` (added, see q2).

## Owner answers

The owner gave all three as assumptions: accepted readings, not facts stated by the source.

| id | answer that held | where it is honoured |
| --- | --- | --- |
| q1 | A separate `buyer` role places the order and records its number. | `PlaceOrder`, addressed to `buyer` |
| q2 | A submitted request has no cancelled end. Closing the first form stops the run with no request made; closing the form of a request sent back is neither an answer nor a withdrawal. | `SubmitRequest` `notSubmitted` ends the run; `ReviseRequest` `dismissed` asks again |
| q3 | No extra route: the order step stays open until an order number is recorded; problems with the item are settled outside the process. | `PlaceOrder` `dismissed` asks again |

## Ambiguities and decisions

- **"Once approved, the request is ordered" and "the finance team must also approve it".** Both decide an approved request above 1000 euros. The more specific wins: it is ordered only after finance approves too.
- **"above 1000 euros".** Exactly 1000 goes straight to ordering; 1000.01 goes to finance.
- **An amount edited in a revision.** The manager reviews every edit, and `CheckAmount` reads the amount they last approved.
- **"anyone rejects it".** Only the manager and finance can reject, as the source gives no one else that action.
- **The manager or finance closes the form.** The source does not say. Closing decides nothing, and the form is asked again.
- **The name `notSubmitted`.** The source names no such end; the name was chosen here.
- **Number of send-backs, time limits.** The source gives none, so the loop is unbounded and there are no deadlines or reminders.
- **Reason for a rejection, telling the requester the result.** The source asks for neither, so neither was added.
- **Unusable answers.** Text of spaces only, or a send-back without a question, is asked again with a note. The smallest cost the form accepts is 0.01 euros.

## Outside resources

None, so there is no `fixtures/` folder. The buyer places the order outside the process and records only its number.

## Departures

None in the tables: every rule of the source is expressed.

One limit concerns people: "Their manager" is addressed as the role `manager`. The library does not work out which manager belongs to which requester; the host that assigns roles must do that.

## Findings left

- **Advisory: `smoke-PurchaseRequest-ordered` fails.** The generated path enters an amount of 1 but expects the finance route. `CheckAmount` correctly sends 1 euro straight to ordering, and the run still ends `ordered`. The chart was left as it is; the Reviewer agreed.
- **Note: four `NEEDED` crossings (`item`, `reason`, `amount`, `question`).** No path checks these values where they are used, because this way of working allows no hand-written path files. The data-flow check does prove that every required read has a writer on every route. The Reviewer agreed to leave it.

## Untested

- **The finance branch.** No path in the check runs through `FinanceReview`; its routes and rules are proved statically. The Reviewer reports one scratch run outside the check (sent back, revision form closed once, resubmitted at 1200, approved by manager and finance, ordered) that ended `ordered`. A finance rejection has not been run at all.
- **The send-back loop and the re-asks.** Outside that scratch run, these are proved only by the routes and rule cases.
- **What the forms show.** No check asserts that the right values and question appear in them.
- **Real use.** Nothing was tested with real people, or with a host assigning the roles.
- **Real agent.** None: no agent states.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (PurchaseRequest 20 pairs, 10 covering routes)
cases: ok (6 table leaves, 868 cases, 10 from cases.json)
paths-needed: 4 crossings, 4 no path checks
dataflow: ok (14 required reads checked on every route)
smoke: 3 path(s) generated: smoke-PurchaseRequest-rejected, smoke-PurchaseRequest-ordered, smoke-PurchaseRequest-notSubmitted
  NEEDED      PurchaseRequest: var item (SubmitRequest, ReviseRequest → ManagerReview, ReviseRequest, FinanceReview, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var reason (SubmitRequest, ReviseRequest → ManagerReview, ReviseRequest, FinanceReview, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var amount (SubmitRequest, ReviseRequest → ManagerReview, ReviseRequest, CheckAmount, FinanceReview, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var question (ManagerReview → ReviseRequest): no path checks it where it is used
PASS       smoke-PurchaseRequest-notSubmitted (notSubmitted)
FAIL       smoke-PurchaseRequest-ordered (route CheckAmount:aboveLimit: not found after ManagerReview;route FinanceReview:approved: not found after ManagerReview)
PASS       smoke-PurchaseRequest-rejected (rejected)
mapping: ok
hard: 0
advisory: 1
  smoke: FAIL       smoke-PurchaseRequest-ordered (route CheckAmount:aboveLimit: not found after ManagerReview;route FinanceReview:approved: not found after ManagerReview) (logs/check/smoke-PurchaseRequest-ordered.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: SubmitRequest: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ManagerReview: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: ReviseRequest: asks revision
  Person-->>PurchaseRequest: answers revision
  PurchaseRequest->>Person: FinanceReview: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: PlaceOrder: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ReviseRequest —resubmitted→ ManagerReview
  Note over PurchaseRequest: again: FinanceReview —approved→ PlaceOrder
```

## Review

Verdict: `accepted`.

- **design** Check advisory: smoke-PurchaseRequest-ordered fails. Not a fault of the library: the generated path enters amount 1, so CheckAmount correctly takes withinLimit, while the path expects aboveLimit and FinanceReview. The Designer's reason for leaving it is fair. In a reviewer scratch run (send back, revision form declined once, resubmitted with amount 1200, manager and finance approve, order) the run went through FinanceReview and ended ordered. That run is not part of the check, and it did not cover a finance rejection. Fix: No change to the chart. Report that the check's one advisory comes from the generated path's data. (minor)
- **design** Check notes (paths-needed): no path in the check verifies item, reason, amount or question where they are used. The dataflow check does prove that every required read has a writer on every route. Fix: No change. Report it as a limit of what the check covers. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 1 advisory finding(s).
