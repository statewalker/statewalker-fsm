# RESULT: purchase requests

## Processes

One process, `PurchaseRequest`; it spawns none. One run takes one request from the requester to an order (`ordered`) or a stop (`rejected`).

| state | what it does |
| --- | --- |
| `Request` | the requester fills in what, why and the amount in euros |
| `ManagerApproval` | the phase holding the review loop: `ManagerReview` (the manager approves, rejects or sends back with a question) and `Revise` (the requester answers by editing the request) |
| `CheckAmount` | decides from the latest amount and `financeThreshold` (start parameter, default 1000) whether finance is needed |
| `FinanceReview` | finance approves or rejects |
| `Order` | the orderer records the order number |

The run's result is `orderNumber` at `ordered`, and `stopped` (`by`, `cause`, `comment`) at `rejected`.

Real agent (step 5b): none: no agent states, so no prompts and no stand-ins.

Check runs by the Designer: 5, each including `validate --strict` (3 on the first visit, one of them on a throwaway copy; 2 after the review). The last one: no hard and no advisory finding, 9 of 9 smoke paths pass.

## Owner answers

| question | answer | honoured by |
| --- | --- | --- |
| `q1` | whoever orders is a separate `orderer` role that any person may hold | `Order`, addressed to the role `orderer` |
| `q2` | a withdrawal, a reviewer declining to act or an order not placed ends as `rejected`, and the result says who stopped it and why; no third end | the decline rule of `Request`, `ManagerReview`, `Revise`, `FinanceReview` and `Order`: event `rejected`, with `stopped.cause` `withdrawn` (requester), `declined` (manager, finance) or `cancelled` (orderer) |
| `q3` | no limit on send-backs | the loop `ManagerReview` `sentBack`, `Revise` `resubmitted`: no counter; the manager ends it by approving or rejecting, the requester by withdrawing |

## Ambiguities and decisions

- **"above 1000 euros"**: strict. 1000 goes straight to `Order`; 1000.01 goes to finance.
- **An edit that changes the amount**: `CheckAmount` runs after the manager's approval, on the latest version of the request.
- **"answers the question by editing the request"**: there is no separate answer field. An unchanged request may be resubmitted; the manager, shown the question again, judges it.
- **Reason for a rejection**: the source asks for none. The comment is optional; without one, `stopped.comment` is empty and `stopped.cause` is the why.
- **Deadlines**: the source names none, so each form waits until it is answered.
- **"Anyone on the team"**, **"Their manager"**: the process addresses roles and does not check who belongs to the team or who manages whom, nor stop one person from holding two roles.
- **Unusable answers** (assumed): an item, reason, question or order number of spaces is asked again; the amount must be at least 0.01.

## Outside resources

None, so `fixtures/` is empty. The orderer places the order outside the run and reports its number in the form.

## Departures

None: every rule is in the charts' tables.

## Findings left

- **Minor, from the Reviewer's acceptance**: both smoke paths through `FinanceReview` run with `financeThreshold` lowered to 200 and an amount of 240, so no kept path plays a request above the default 1000. Left because the smoke paths are generated, and the Designer may not write path files by hand. The `CheckAmount` rule cases prove the default (1000 within, 1000.01 above). Before the review, a throwaway copy did play 2600 euros at the default through finance's approval to `ordered`; that was before the last change to the `FinanceReview` rejection rule, and it is not kept in `paths/`.
- **Contested, the fix only**: the Reviewer asked for a hand path `paths/finance-rejects.json`. Instead, `FinanceReview`'s `rejected` rule takes every answered form that is not an approval (the form admits only approve or reject), and the generated `smoke-PurchaseRequest-rejected-4` plays finance's rejection. The Reviewer then accepted the library.

## Untested

- The manager declining to review, and finance declining to review: proved by rule cases only, no run plays them.
- More than one send-back in a run, and a repeat of the same question and an unchanged edit: the smoke paths go round the loop once.
- An edit that moves the amount across the threshold: no run plays it.
- The values shown in the forms: the check notes (`NEEDED`) that no path checks `request` or `question` where a later state uses it.
- Delivery of each form to the right person: roles are declared, but the check answers every form itself.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (PurchaseRequest 18 pairs, 8 covering routes)
cases: ok (6 table leaves, 1949 cases, 29 from cases.json)
paths-needed: 2 crossings, 2 no path checks
dataflow: ok (6 required reads checked on every route)
covering routes of PurchaseRequest (8; 9 smoke paths):
  Request:submitted → ManagerApproval/ManagerReview:approved → CheckAmount:financeNeeded → FinanceReview:approved → Order:ordered
  Request:submitted → ManagerApproval/ManagerReview:sentBack → ManagerApproval/Revise:resubmitted → ManagerApproval/ManagerReview:rejected
  Request:reask → Request:rejected
  Request:submitted → ManagerApproval/ManagerReview:sentBack → ManagerApproval/Revise:reask → ManagerApproval/Revise:rejected
  Request:submitted → ManagerApproval/ManagerReview:approved → CheckAmount:financeNeeded → FinanceReview:reask → FinanceReview:rejected
  Request:submitted → ManagerApproval/ManagerReview:approved → CheckAmount:withinLimit → Order:rejected
  Request:submitted → ManagerApproval/ManagerReview:reask → ManagerApproval/ManagerReview:rejected
  Request:submitted → ManagerApproval/ManagerReview:approved → CheckAmount:withinLimit → Order:reask → Order:ordered
rule cases (one per leaf and event):
  PurchaseRequest/Request:submitted ← request answered {"item":"Ergonomic office chair","reason":"My current chair hurts my back","amount":240}
  PurchaseRequest/Request:rejected ← request declined
  PurchaseRequest/Request:reask ← request answered {"item":"  ","reason":"For work","amount":20}
  PurchaseRequest/ManagerReview:approved ← managerReview answered {"decision":"approve"}
  PurchaseRequest/ManagerReview:rejected ← managerReview answered {"decision":"reject","comment":"We bought chairs last month"}
  PurchaseRequest/ManagerReview:reask ← managerReview answered {"decision":"sendBack"}
  PurchaseRequest/ManagerReview:sentBack ← managerReview answered {"decision":"sendBack","question":"Does the price include delivery?"}
  PurchaseRequest/Revise:resubmitted ← revise answered {"item":"Ergonomic office chair, delivered","reason":"My current chair hurts my back","amount":265}
  PurchaseRequest/Revise:rejected ← revise declined
  PurchaseRequest/Revise:reask ← revise answered {"item":"Chair","reason":" ","amount":240}
  PurchaseRequest/CheckAmount:withinLimit ← {"financeThreshold":1000,"request":{"item":"Ergonomic office chair","reason":"My current chair hurts my back","amount":240},"Order_rounds":0,"orderNumber":"PO-2024-0117"}
  PurchaseRequest/CheckAmount:financeNeeded ← {"financeThreshold":200,"request":{"item":"Ergonomic office chair","reason":"My current chair hurts my back","amount":240},"Order_rounds":0,"orderNumber":"PO-2024-0117"}
  PurchaseRequest/FinanceReview:rejected ← financeReview answered {"decision":"reject","comment":"Over this quarter's budget"}
  PurchaseRequest/FinanceReview:approved ← financeReview answered {"decision":"approve"}
  PurchaseRequest/Order:ordered ← order answered {"orderNumber":"PO-2024-0117"}
  PurchaseRequest/Order:rejected ← order declined
  PurchaseRequest/Order:reask ← order answered {"orderNumber":"  "}
smoke: 9 path(s) generated: smoke-PurchaseRequest-ordered, smoke-PurchaseRequest-rejected, smoke-PurchaseRequest-rejected-2, smoke-PurchaseRequest-rejected-3, smoke-PurchaseRequest-rejected-4, smoke-PurchaseRequest-rejected-5, smoke-PurchaseRequest-rejected-6, smoke-PurchaseRequest-ordered-2, smoke-PurchaseRequest-ordered-3
  NEEDED      PurchaseRequest: var request (Request, Revise → ManagerReview, Revise, CheckAmount, FinanceReview, Order): no path checks it where it is used
  NEEDED      PurchaseRequest: var question (ManagerReview → Revise): no path checks it where it is used
PASS       smoke-PurchaseRequest-ordered-2 (ordered)
PASS       smoke-PurchaseRequest-ordered-3 (ordered)
PASS       smoke-PurchaseRequest-ordered (ordered)
PASS       smoke-PurchaseRequest-rejected-2 (rejected)
PASS       smoke-PurchaseRequest-rejected-3 (rejected)
PASS       smoke-PurchaseRequest-rejected-4 (rejected)
PASS       smoke-PurchaseRequest-rejected-5 (rejected)
PASS       smoke-PurchaseRequest-rejected-6 (rejected)
PASS       smoke-PurchaseRequest-rejected (rejected)
smoke kept: 9 path(s); unreproduced: 0 (logs/check/unreproduced/)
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
  PurchaseRequest->>Person: Request: asks request
  Person-->>PurchaseRequest: answers request
  Note over PurchaseRequest: ManagerApproval
  PurchaseRequest->>Person: ManagerReview: asks managerReview
  Person-->>PurchaseRequest: answers managerReview
  PurchaseRequest->>Person: Revise: asks revise
  Person-->>PurchaseRequest: answers revise
  Note over PurchaseRequest: again: Revise —resubmitted→ ManagerReview
  PurchaseRequest->>Person: FinanceReview: asks financeReview
  Person-->>PurchaseRequest: answers financeReview
  PurchaseRequest->>Person: Order: asks order
  Person-->>PurchaseRequest: answers order
  Note over PurchaseRequest: again: FinanceReview —approved→ Order
```

## Review

Verdict: `accepted`.

- **design** Both smoke paths through FinanceReview (ordered and rejected-4) run with financeThreshold lowered to 200 and an amount of 240. No run plays a request above the default 1000 euros; the default threshold is proved by the CheckAmount rule cases only (1000 within, 1000.01 above). Fix: None required to accept. A path with an amount such as 2600 at the default threshold would prove it, but the Designer may not write path files by hand. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
