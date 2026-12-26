# RESULT: Purchase requests

The source is formalized as one process, `PurchaseRequest`. The Reviewer accepted it with two minor findings, both left open (see "Findings left").

## Processes

`PurchaseRequest` takes one purchase request from the requester's form through its approvals to an order or a rejection. It takes no parameters and spawns no process. Every state's events are a CEL table in the chart; there is no process code.

| state | role | what it does | events |
| --- | --- | --- | --- |
| `FillRequest` | requester | fills in `item`, `reason`, `amount`; after a send-back, sees the question and edits the last values | `submitted`, `rejected` (withdrawn) |
| `ReviewRequest` | manager | approves, rejects, or sends back with a question | `approved`, `sentBack`, `rejected` |
| `CheckAmount` | (decision) | compares `amount` with `constants.financeThreshold`, 1000 euros | `financeNeeded`, `financeNotNeeded` |
| `ReviewFinance` | finance | approves or rejects | `approved`, `rejected` |
| `OrderRequest` | buyer | orders the request and records `orderNumber` | `ordered`, `rejected` (cancelled) |

Ends: `ordered`, with `orderNumber` recorded; `rejected`, with no order number. `status` says how the request ended: `ordered`, `withdrawn`, `declined` or `cancelled`.

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| `q1` | A request the requester gives up on ends as rejected; there is no separate "withdrawn" end. | `FillRequest`: declining the form, on any visit, sends `rejected` to the end `rejected`, `status` `withdrawn` |
| `q2` | When an approved request cannot be ordered, the person ordering declines it and it ends as rejected; the requester can make a new request. | `OrderRequest`: declining the form sends `rejected` to the end `rejected`, `status` `cancelled`; no retry |
| `q3` | No limit on send-backs: the manager ends the exchange by approving or rejecting. | the loop `ReviewRequest` `sentBack` to `FillRequest` `submitted` to `ReviewRequest` has no counter and no bound |

`q1` and `q2` are the owner's assumptions, since the source does not cover them.

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "Once approved, the request is ordered" against "the finance team must also approve it after the manager does" | The more specific sentence wins: above 1000 euros, approved means by both. |
| "above 1000 euros", for exactly 1000 | No finance approval at exactly 1000 euros. |
| Which amount counts after an edit | The last one submitted: `CheckAmount` runs after the manager's approval. |
| "whoever orders" names no role | The role is called `buyer`, an assumed name. |
| A manager or finance member declines the form without a verdict | It counts as a rejection. |
| A send-back without a question | The manager is asked again: the source sends it back "with a question". |
| The requester resubmits without a change | Accepted: the manager judges whether the question is answered. |
| Blank text, or a cost of zero | Refused: `item`, `reason` and `orderNumber` may not be blank, and `amount` is at least 0.01. A new form shows 0 as the cost. |
| A reason for a rejection; a deadline for a step | Neither is asked for or added: the source names none. |
| "Anyone on the team", "their manager" | Forms are addressed to roles. The process does not check team membership or who manages whom. |
| How a rejected request ended | The source has one rejected end; `status` was added to tell the causes apart. |

## Outside resources

None, so there is no `fixtures/` folder. The buyer places the order outside the process and records its number in a form.

## Departures

None: the tables express every rule of the source.

## Findings left

- **No path checks `item`, `reason` and `amount` where they are used** (four `NEEDED` notes in the check cover these and `question`; Reviewer: minor). Left because this role writes no path files. The data flow is proved statically, and the smoke run to `ordered` showed the three values in the manager's, finance's and buyer's forms. Optional fix: a path asserting them there.
- **No path takes the send-back, so none checks `question`** (Reviewer: minor). Left for the same reason. The Reviewer reports running it once on a copy of the library: sent back, amount edited from 500 to 1200, approved, passed by finance, ordered. The form reopened with the question and the last values, and the edited amount brought in finance. Optional fix: a send-back path in `paths/`.

## Untested

- The library keeps no repeatable run of the send-back loop; the Reviewer's single run is the only live evidence.
- The two smoke paths cover the route through finance to `ordered`, and the requester's withdrawal to `rejected`. The route without finance, the rejections by the manager and finance, and the buyer's decline are proved only by the static route and rule checks.
- Whether a host gives each form only to a person holding its role: the chart names the roles, and the runs did not test it.
- Real agent (step 5b): none, as there are no agent states. Real outside systems: none.

## Runs

The Designer ran the check three times, each including `validate --strict`. The first run's two smoke paths failed because the request form's defaults read values absent on the first visit; that was fixed, and the later two runs were clean.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (PurchaseRequest 15 pairs, 7 covering routes)
cases: ok (5 table leaves, 429 cases, 11 from cases.json)
paths-needed: 4 crossings, 4 no path checks
dataflow: ok (10 required reads checked on every route)
smoke: 2 path(s) generated: smoke-PurchaseRequest-ordered, smoke-PurchaseRequest-rejected
  NEEDED      PurchaseRequest: var item (FillRequest → ReviewRequest, ReviewFinance, OrderRequest): no path checks it where it is used
  NEEDED      PurchaseRequest: var reason (FillRequest → ReviewRequest, ReviewFinance, OrderRequest): no path checks it where it is used
  NEEDED      PurchaseRequest: var amount (FillRequest → ReviewRequest, CheckAmount, ReviewFinance, OrderRequest): no path checks it where it is used
  NEEDED      PurchaseRequest: var question (ReviewRequest → FillRequest): no path checks it where it is used
PASS       smoke-PurchaseRequest-ordered (ordered)
PASS       smoke-PurchaseRequest-rejected (rejected)
mapping: ok
hard: 0
advisory: 0
```

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillRequest: asks request
  Person-->>PurchaseRequest: answers request
  PurchaseRequest->>Person: ReviewRequest: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: ReviewFinance: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: OrderRequest: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ReviewRequest —sentBack→ FillRequest
  Note over PurchaseRequest: again: ReviewFinance —approved→ OrderRequest
```

## Review

Verdict: `accepted`.

- **design** check.txt NEEDED notes for item, reason and amount (FillRequest -> ReviewRequest, CheckAmount, ReviewFinance, OrderRequest): no path file asserts the values where they are used. Real as a coverage gap, not a library fault; the contest is fair (the role writes no path files). The smoke trace to ordered shows the three values in the manager's, finance's and buyer's forms. Fix: Optional: add a path that asserts the three values in the review and order forms. (minor)
- **design** check.txt NEEDED note for question (ReviewRequest -> FillRequest): no path file or smoke path takes the send-back. The contest is fair. The reviewer ran it once on a copy of the library (send back, edit 500 to 1200, approve, finance, order): the form reopened with the question and the last values, the manager saw 'You asked', finance was required by the edited amount, and the run ended ordered. The library still holds no path for this loop. Fix: Optional: add a send-back path to paths/. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
