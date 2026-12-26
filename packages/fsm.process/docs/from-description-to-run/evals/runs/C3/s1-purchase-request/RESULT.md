# RESULT: purchase requests

The source became one process, `PurchaseRequest`, with two ends: `ordered` and `rejected`. The Reviewer accepted it with two minor findings, neither needing a change. The last check has no hard finding: `validate --strict` gives no error or warning, routes, rule cases and data flow are ok, and 6 of the 9 generated smoke paths pass. The other 3 are contested below.

The Designer ran the check four times, each including one `validate --strict`. There was one design visit and no send-back.

## Processes

**`PurchaseRequest`**: takes one request from the requester, through its approvals, to an order. It spawns nothing and has no agent, timer or code; every state's events are a CEL table. Its one start parameter is `financeThreshold` (default 1000, in euros).

| state | who | what it does |
| --- | --- | --- |
| `FillRequest` | requester | gives the item, the reason and the amount |
| `Review` | manager, requester | composite: the review and its send-backs, sharing `question` |
| `Review/ReviewRequest` | manager | approves, rejects, or sends back with a question |
| `Review/EditRequest` | requester | answers the question by editing the request |
| `CheckAmount` | (decision) | compares the approved amount with `financeThreshold` |
| `ApproveFinance` | finance | approves or rejects a request above the threshold |
| `OrderRequest` | buyer | orders, and records `orderNumber` |

A run that ends `rejected` names in `rejectedBy` who ended it: `requester`, `manager`, `finance` or `buyer`.

Real agent (step 5b): none: no agent states.

## Owner answers

| question | answer that held | where it is honoured |
| --- | --- | --- |
| q1: the requester gives up, at the first form or after a send-back | the request ends as `rejected`, with the requester shown as the one who ended it, and no separate "withdrawn" outcome | rule `rejected` of `FillRequest` and of `Review/EditRequest`: declining the form sets `rejectedBy` to `requester` |
| q2: an approved request cannot be ordered, or the buyer declines | it ends as `rejected`, with no order number; if the item is still wanted, the requester makes a new request | rule `rejected` of `OrderRequest`: declining the form sets `rejectedBy` to `buyer` and leaves `orderNumber` unset; no route leads back |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "above 1000 euros" | strictly above: 1000 goes to ordering, 1000.01 to finance. An amount that could not be read would go to finance. |
| "the amount", when an edit changes it | the amount the manager last approved. An edit can bring a request under the threshold, and it then needs no finance approval. |
| "Once approved" | every approval needed: the manager's, and finance's above the threshold |
| "anyone rejects it", when the manager or finance declines the form | the same as rejecting, with `rejectedBy` naming that role |
| the requester giving up | the event is named `rejected`, not `withdrawn` as in the analysis, because the event that leaves the process names its end |
| "whoever orders" | a separate role, `buyer`: an assumed name, which any person may hold |
| "Their manager" | the chart names only the role `manager`; the host decides who holds it |
| "Anyone on the team" | says who may start a run; team membership is not checked |
| "sends it back", with no number of times | no limit: the manager ends the loop by deciding, the requester by giving up |
| "with a question" | needed to send back. A send-back without one is asked again. The manager sees their last question on the next review. |
| "answers the question by editing the request" | the edited request is the answer; there is no separate answer field, and an unchanged resubmission is accepted |
| a reason for a rejection, which the source does not mention | not required |
| blank or unusable values, which the source does not mention | an amount below 0.01 is refused by the form; an item, reason or order number of spaces only is asked again |

## Outside resources

None, so there is no `fixtures/` folder. The buyer orders outside the process and records only the order number.

## Departures

None: every rule is expressed in the tables.

## Findings left

- **`smoke-PurchaseRequest-ordered-2`, not ended (contested; the Reviewer calls the reason fair).** Its route needs an amount of at most 1000 euros, but the generator always answers `FillRequest` with the first hand case, 1450 euros, so the run goes to finance. The generator cannot feed a smaller amount back, because the amount is a field of the variable `request`. Splitting `request` into separate variables should allow it, but by the documented D5 rule would bring a strict warning on `Review`; this was not tried. Putting the small case first would only move the failure to the route through finance.
- **`smoke-PurchaseRequest-rejected-5`, not ended (contested, same cause; the Reviewer calls the reason fair).** Its route is the buyer declining an order within the threshold.
- **`smoke-PurchaseRequest-rejected-4`, refused (contested; the Reviewer calls the reason fair).** It first answers finance's approval with an empty decision, which the form's schema refuses, so this re-ask cannot happen.
- **`NEEDED` notes for `request` and `question` (open; the check does not count them as findings).** They ask for hand-written paths checking these values where they are used, and this way of working writes no path files. The log of a send-back run showed both values in the forms, but no automatic check asserts it.

## Untested

No passing run covers these; the route check and the rule cases do:
- the buyer declining to order (owner answer q2);
- finance rejecting, or declining its form;
- the manager declining the form (a manager's reject is run);
- a request within the threshold ordered without a send-back (after an edit it is run);
- a blank order number being asked again.

Neither the layers nor the smoke paths prove:
- that a form reaches the right person: whether the host gives each role to the right one, "their manager" above all;
- that the order number is real, or that an order was placed: the process records what the buyer types;
- how real people read the forms' wording: every answer in the check was generated or written by hand.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes)
cases: ok (6 table leaves, 1019 cases, 20 from cases.json)
paths-needed: 2 crossings, 2 no path checks
dataflow: ok (6 required reads checked on every route)
covering routes of PurchaseRequest (8; 9 smoke paths):
  FillRequest:submitted → Review/ReviewRequest:approved → CheckAmount:aboveLimit → ApproveFinance:approved → OrderRequest:ordered
  FillRequest:submitted → Review/ReviewRequest:sentBack → Review/EditRequest:resubmitted → Review/ReviewRequest:rejected
  FillRequest:reask → FillRequest:rejected
  FillRequest:submitted → Review/ReviewRequest:sentBack → Review/EditRequest:reask → Review/EditRequest:rejected
  FillRequest:submitted → Review/ReviewRequest:approved → CheckAmount:aboveLimit → ApproveFinance:reask → ApproveFinance:rejected
  FillRequest:submitted → Review/ReviewRequest:approved → CheckAmount:withinLimit → OrderRequest:rejected
  FillRequest:submitted → Review/ReviewRequest:reask → Review/ReviewRequest:rejected
  FillRequest:submitted → Review/ReviewRequest:approved → CheckAmount:withinLimit → OrderRequest:reask → OrderRequest:ordered
rule cases (one per leaf and event):
  PurchaseRequest/FillRequest:submitted ← fill answered {"item":"Two standing desks","reason":"Two new colleagues start in March and have no desk.","amount":1450}
  PurchaseRequest/FillRequest:rejected ← fill declined
  PurchaseRequest/FillRequest:reask ← fill answered {"item":"A 27-inch monitor","reason":"   ","amount":320.5}
  PurchaseRequest/ReviewRequest:approved ← review answered {"decision":"approve"}
  PurchaseRequest/ReviewRequest:rejected ← review answered {"decision":"reject"}
  PurchaseRequest/ReviewRequest:reask ← review answered {"decision":"sendBack"}
  PurchaseRequest/ReviewRequest:sentBack ← review answered {"decision":"sendBack","question":"Can we reuse the desks from the old office?"}
  PurchaseRequest/EditRequest:resubmitted ← edit answered {"item":"One standing desk, with delivery","reason":"Two new colleagues start in March; one of them takes a desk from the old office.","amount":760}
  PurchaseRequest/EditRequest:rejected ← edit declined
  PurchaseRequest/EditRequest:reask ← edit answered {"item":"  ","reason":"x","amount":1}
  PurchaseRequest/CheckAmount:aboveLimit ← {"financeThreshold":1000,"request":{"item":"One standing desk, with delivery","reason":"Two new colleagues start in March; one of them takes a desk from the old office."},"question":"Can we reuse the 
  PurchaseRequest/CheckAmount:withinLimit ← {"financeThreshold":1000,"request":{"item":"One standing desk, with delivery","reason":"Two new colleagues start in March; one of them takes a desk from the old office.","amount":999},"question":"Can 
  PurchaseRequest/ApproveFinance:reask ← finance answered {"decision":""}
  PurchaseRequest/ApproveFinance:rejected ← finance answered {"decision":"reject","comment":"Over this quarter's budget."}
  PurchaseRequest/ApproveFinance:approved ← finance answered {"decision":"approve"}
  PurchaseRequest/OrderRequest:ordered ← order answered {"orderNumber":"PO-2025-0147"}
  PurchaseRequest/OrderRequest:rejected ← order declined
  PurchaseRequest/OrderRequest:reask ← order answered {"orderNumber":"  "}
smoke: 9 path(s) generated: smoke-PurchaseRequest-ordered, smoke-PurchaseRequest-rejected, smoke-PurchaseRequest-rejected-2, smoke-PurchaseRequest-rejected-3, smoke-PurchaseRequest-rejected-4, smoke-PurchaseRequest-rejected-5, smoke-PurchaseRequest-rejected-6, smoke-PurchaseRequest-ordered-2, smoke-PurchaseRequest-ordered-3
  NEEDED      PurchaseRequest: var request (FillRequest, EditRequest → ReviewRequest, EditRequest, CheckAmount, ApproveFinance, OrderRequest): no path checks it where it is used
  NEEDED      PurchaseRequest: var question (ReviewRequest → EditRequest): no path checks it where it is used
NOT ENDED  smoke-PurchaseRequest-ordered-2 (expected ordered; waits on nothing: PurchaseRequest/ApproveFinance)
PASS       smoke-PurchaseRequest-ordered-3 (ordered)
PASS       smoke-PurchaseRequest-ordered (ordered)
PASS       smoke-PurchaseRequest-rejected-2 (rejected)
PASS       smoke-PurchaseRequest-rejected-3 (rejected)
REFUSED    smoke-PurchaseRequest-rejected-4 (refused: invalid: value.decision must be one of "approve", "reject": an answer breaks the form's schema)
NOT ENDED  smoke-PurchaseRequest-rejected-5 (expected rejected; waits on nothing: PurchaseRequest/ApproveFinance)
PASS       smoke-PurchaseRequest-rejected-6 (rejected)
PASS       smoke-PurchaseRequest-rejected (rejected)
smoke kept: 6 path(s); unreproduced: 3 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 3
  smoke: NOT ENDED  smoke-PurchaseRequest-ordered-2 (expected ordered; waits on nothing: PurchaseRequest/ApproveFinance) (logs/check/smoke-PurchaseRequest-ordered-2.txt)
  smoke: REFUSED    smoke-PurchaseRequest-rejected-4 (refused: invalid: value.decision must be one of "approve", "reject": an answer breaks the form's schema) (logs/check/smoke-PurchaseRequest-rejected-4.txt)
  smoke: NOT ENDED  smoke-PurchaseRequest-rejected-5 (expected rejected; waits on nothing: PurchaseRequest/ApproveFinance) (logs/check/smoke-PurchaseRequest-rejected-5.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% PurchaseRequest
sequenceDiagram
  participant PurchaseRequest as PurchaseRequest
  actor Person
  PurchaseRequest->>Person: FillRequest: asks fill
  Person-->>PurchaseRequest: answers fill
  Note over PurchaseRequest: Review
  PurchaseRequest->>Person: ReviewRequest: asks review
  Person-->>PurchaseRequest: answers review
  PurchaseRequest->>Person: EditRequest: asks edit
  Person-->>PurchaseRequest: answers edit
  Note over PurchaseRequest: again: EditRequest —resubmitted→ ReviewRequest
  PurchaseRequest->>Person: ApproveFinance: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: OrderRequest: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: ApproveFinance —approved→ OrderRequest
```

## Review

Verdict: `accepted`.

- **design** smoke-PurchaseRequest-ordered-2 and smoke-PurchaseRequest-rejected-5 do not end (advisory, contested; the reason is fair). The generator answers FillRequest with the 1450 euro case, so these within-limit routes go to ApproveFinance. As a result the buyer's rejection (owner q2), the re-ask on a blank order number and a direct order without a send-back are not run end to end. They are covered by the route layer and the OrderRequest rule cases. The within-limit order after an edit passes in smoke-PurchaseRequest-ordered-3. Fix: No library change needed; name the unrun routes in the report. Putting the small FillRequest case first would only move the failure onto the above-limit order route. (minor)
- **design** smoke-PurchaseRequest-rejected-4 is refused (advisory, contested; the reason is fair). The generator answers ApproveFinance with an empty decision to force a re-ask, and the approval form's schema refuses it. Finance's rejection is therefore not run end to end; the route layer and the ApproveFinance rule cases 'rejects' and 'declines the form' cover it. Fix: No library change needed; say in the report that finance's rejection has no passing run. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 3 advisory finding(s).
