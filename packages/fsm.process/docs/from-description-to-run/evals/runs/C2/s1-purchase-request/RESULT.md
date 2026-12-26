# RESULT: Purchase requests

## Processes

- `PurchaseRequest`: takes one purchase request to a recorded order or a rejection. It spawns no other process.
  - States: `FillRequest` (requester), `ReviewRequest` (manager), `AnswerQuestion` (requester), `CheckAmount` (decision), `ApproveFinance` (finance), `PlaceOrder` (orderer).
  - Ends: `ordered` (with `orderNumber`) and `rejected` (`status` names the cause: `rejectedByManager`, `rejectedByFinance`, `withdrawn`, `cancelled`).
  - Parameter: `financeThreshold`, in euros, default 1000.

Every state's events are a CEL table in the chart; there is no process code. The Designer ran the check once, `validate --strict` included, and it was clean; the check stage then ran it again, also clean.

Real agent run: none: no agent states.

## Owner answers

The owner gave both as assumptions; the source does not state them.

| question | answer | honoured by |
| --- | --- | --- |
| q1: the requester gives up, on the first form or when asked a question | the request ends as rejected, with no separate withdrawn end | the `rejected` rule of `FillRequest` and of `AnswerQuestion` (form declined), to the end `rejected`, `status` `withdrawn` |
| q2: whoever orders declines | the request ends as rejected with no order number, and goes back to nobody | the `rejected` rule of `PlaceOrder` (form declined), to the end `rejected`, `status` `cancelled`, `orderNumber` not set |

## Ambiguities and decisions

- "whoever orders records the order number" names no job: the role is called `orderer` (assumed).
- "above 1000 euros" is read strictly: exactly 1000 goes straight to ordering, 1000.01 goes to finance.
- Which amount counts after an edit: the latest one, read by `CheckAmount` after the manager's approval, so an edit across the threshold changes the route.
- "Once approved" (step 5) and "the finance team must also approve it" (step 4) both decide a request above the threshold: step 4 is more specific, so finance approves before the order.
- "answers the question by editing the request": the edit is the answer, with no separate answer field. A resubmission with nothing changed is accepted, and the manager judges it.
- The manager or finance declines the form instead of choosing: the same as their reject.
- The question loop has no bound in the source, so it has none here: the manager ends it by approving or rejecting, the requester by declining.
- An unusable answer is not in the source: an item, reason or order number of spaces only, or a send-back without a question, is asked again. An amount below 0.01 is refused by the form.
- "Anyone on the team" and "Their manager": the process checks neither team membership nor who a requester's manager is. The forms are addressed to the roles `requester` and `manager`.
- A rejection's reason, telling the requester the result, and deadlines: the source asks for none, so none was added.
- Added beyond the source: `status`, to tell apart the causes sharing the `rejected` end, and `financeThreshold` as a parameter holding the source's 1000.

## Outside resources

None, so there is no `fixtures/` folder. The purchase itself is made by the orderer outside the run, which only records the order number.

## Departures

None: the tables express every rule of the source.

## Findings left

- Open (Reviewer, minor; the library was accepted with it): when `FillRequest` is asked again because the item or reason is only spaces, the form has no defaults, so the requester types all three fields again. Not fixed, because the library is reported as it was judged. No route or result depends on it.
- Contested (four `NEEDED` notes, counted neither as hard nor as advisory): no path checks `item`, `reason`, `amount` or `question` where it is used. Hand-written path files are ruled out for this library. The data-flow check proves each value is written on every route that reads it, but not that a form shows the right value.

## Untested

- Values shown after an edit: the generated paths assert no form's content, and none carries an edited request on to an approval, finance or an order.
- An edit that moves the amount across the threshold: the rule cases prove `CheckAmount` on single amounts, and no run makes such an edit.
- The question loop is run once round, not repeated.
- Who may answer a form: enforcing the roles is left to the host that runs the process.
- Agent content and real outside systems: not applicable, there are none.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes)
cases: ok (6 table leaves, 896 cases, 23 from cases.json)
paths-needed: 4 crossings, 4 no path checks
dataflow: ok (15 required reads checked on every route)
covering routes of PurchaseRequest (8; 9 smoke paths):
  FillRequest:submitted → ReviewRequest:approved → CheckAmount:financeNeeded → ApproveFinance:approved → PlaceOrder:ordered
  FillRequest:submitted → ReviewRequest:sentBack → AnswerQuestion:resubmitted → ReviewRequest:rejected
  FillRequest:reask → FillRequest:rejected
  FillRequest:submitted → ReviewRequest:sentBack → AnswerQuestion:reask → AnswerQuestion:rejected
  FillRequest:submitted → ReviewRequest:approved → CheckAmount:financeNeeded → ApproveFinance:reask → ApproveFinance:rejected
  FillRequest:submitted → ReviewRequest:approved → CheckAmount:withinLimit → PlaceOrder:rejected
  FillRequest:submitted → ReviewRequest:reask → ReviewRequest:rejected
  FillRequest:submitted → ReviewRequest:approved → CheckAmount:withinLimit → PlaceOrder:reask → PlaceOrder:ordered
rule cases (one per leaf and event):
  PurchaseRequest/FillRequest:submitted ← request answered {"item":"x","reason":"x","amount":1}
  PurchaseRequest/FillRequest:rejected ← request declined
  PurchaseRequest/FillRequest:reask ← request answered {"item":"  ","reason":"x","amount":1}
  PurchaseRequest/ReviewRequest:approved ← review answered {"decision":"approve","question":""}
  PurchaseRequest/ReviewRequest:rejected ← review declined
  PurchaseRequest/ReviewRequest:reask ← review answered {"decision":"sendBack","question":""}
  PurchaseRequest/ReviewRequest:sentBack ← review answered {"decision":"sendBack","question":"x"}
  PurchaseRequest/AnswerQuestion:resubmitted ← edit answered {"item":"x","reason":"x","amount":1}
  PurchaseRequest/AnswerQuestion:rejected ← edit declined
  PurchaseRequest/AnswerQuestion:reask ← edit answered {"item":"  ","reason":"x","amount":1}
  PurchaseRequest/CheckAmount:withinLimit ← {"financeThreshold":1000,"item":"x","reason":"x","amount":999,"PlaceOrder_rounds":0,"orderNumber":"x","status":"ordered"}
  PurchaseRequest/CheckAmount:financeNeeded ← {"financeThreshold":1000,"item":"x","reason":"x","amount":1001,"PlaceOrder_rounds":0,"orderNumber":"x","status":"ordered"}
  PurchaseRequest/ApproveFinance:approved ← finance answered {"decision":"approve"}
  PurchaseRequest/ApproveFinance:rejected ← finance declined
  PurchaseRequest/PlaceOrder:ordered ← order answered {"orderNumber":"x"}
  PurchaseRequest/PlaceOrder:rejected ← order declined
  PurchaseRequest/PlaceOrder:reask ← order answered {"orderNumber":"  "}
smoke: 9 path(s) generated: smoke-PurchaseRequest-ordered, smoke-PurchaseRequest-rejected, smoke-PurchaseRequest-rejected-2, smoke-PurchaseRequest-rejected-3, smoke-PurchaseRequest-rejected-4, smoke-PurchaseRequest-rejected-5, smoke-PurchaseRequest-rejected-6, smoke-PurchaseRequest-ordered-2, smoke-PurchaseRequest-rejected-7
  NEEDED      PurchaseRequest: var item (FillRequest, AnswerQuestion → ReviewRequest, AnswerQuestion, ApproveFinance, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var reason (FillRequest, AnswerQuestion → ReviewRequest, AnswerQuestion, ApproveFinance, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var amount (FillRequest, AnswerQuestion → ReviewRequest, AnswerQuestion, CheckAmount, ApproveFinance, PlaceOrder): no path checks it where it is used
  NEEDED      PurchaseRequest: var question (ReviewRequest → AnswerQuestion): no path checks it where it is used
PASS       smoke-PurchaseRequest-ordered-2 (ordered)
PASS       smoke-PurchaseRequest-ordered (ordered)
PASS       smoke-PurchaseRequest-rejected-2 (rejected)
PASS       smoke-PurchaseRequest-rejected-3 (rejected)
PASS       smoke-PurchaseRequest-rejected-4 (rejected)
PASS       smoke-PurchaseRequest-rejected-5 (rejected)
PASS       smoke-PurchaseRequest-rejected-6 (rejected)
PASS       smoke-PurchaseRequest-rejected-7 (rejected)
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
  PurchaseRequest->>Person: AnswerQuestion: asks edit
  Person-->>PurchaseRequest: answers edit
  PurchaseRequest->>Person: ApproveFinance: asks finance
  Person-->>PurchaseRequest: answers finance
  PurchaseRequest->>Person: PlaceOrder: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: AnswerQuestion —resubmitted→ ReviewRequest
  Note over PurchaseRequest: again: ApproveFinance —approved→ PlaceOrder
```

## Review

Verdict: `accepted`.

- **design** processes/PurchaseRequest/process.fsm.json, FillRequest: when the form is asked again because the item or reason is only spaces, it has no defaults, so the requester has to type all three fields again. Fix: Give the FillRequest form defaults from item, reason and amount that are empty on the first ask, or leave it as it is. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
