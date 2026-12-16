# Result: Purchase requests → `PurchaseRequest`

One process, `processes/PurchaseRequest/`: `Request` → `Approval` (`Manager`, `Amount`, `Finance`, `Approved`) → `Order`, plus `Withdrawn`. Ends: `ordered`, `rejected` (the two the source names). No agent states, no children, no fixtures.

## check.sh (logs/check/summary.txt)

```
PASS       blank-order-twice (ordered)
PASS       blank-request-twice (ordered)
PASS       boundary-1000 (ordered)
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       ordered-large (ordered)
PASS       ordered-small (ordered)
PASS       purchaser-declines (rejected)
PASS       sendback-no-question-twice (ordered)
PASS       sendback-same-twice (rejected)
PASS       sendback-to-finance (ordered)
PASS       withdrawn-after-sendback (rejected)
PASS       withdrawn (rejected)
```

15 / 15 PASS, no AMBIGUOUS line.

## Real agent (step 5b)

None: no agent states. Every step of the source is a person's step or a decision from data, so there is no `summary-claude.txt`.

## Counts

- `validate` runs: 2 (1st: only P1, as step 2 expects; 2nd: `valid: PurchaseRequest`, no warnings), plus the one `check.sh` runs itself.
- `check.sh` runs: 1 (all PASS).

## Outside resources and fakes

- The supplier / ordering system: outside the run. The purchaser orders there and records the order number in the `order` form (patterns.md, "a person who acts in an outside system and reports back"). No fake.

## Ambiguities in the source and what I decided

1. **Who orders.** "whoever orders records the order number" names no one: a role `purchaser` (patterns.md).
2. **"Above 1000 euros".** Read as strictly greater: 1000.00 goes to the manager only (path `boundary-1000`); 1000.01 goes to finance.
3. **"Their manager"**: addressed by role `manager` (roles only; the run does not resolve the requester's own manager).
4. **The finance team** acts as one approver (one `approval` form to role `finance`); the source does not say how many in the team must approve.
5. **Send-back loop is unbounded**: the source gives no limit. Tested with the same question and an unchanged resubmission twice (`sendback-same-twice`).
6. **A send-back without a question** is not one the source allows ("with a question"): the review form is asked again (`sendback-no-question-twice`).
7. **Blank text** in item / reason / order number (spaces only) is asked again; the schema handles empty strings and a missing amount.
8. **Currency / amount**: a number of euros, at least 0; no upper bound, no cents rule.
9. **A send-back may change the amount** across the limit: the amount route is decided after the manager's (last) approval, on the edited request (`sendback-to-finance`: 800 → 1200 goes to finance).
10. **Finance sees** the request only after the manager approved ("after the manager does").

## Declines (every form can be declined)

| Form | Decline goes to | Variables | Path |
| --- | --- | --- | --- |
| `request` (requester), first visit or after a send-back | `Withdrawn` → `rejected` (the source's not-success end) | `status: "withdrawn"`, `rejectedBy: "requester"` | `withdrawn`, `withdrawn-after-sendback` |
| `review` (manager) | `rejected` (an approver who declines rejects) | `managerDecision: "declined"`, `rejectedBy: "manager"` | `manager-declines` |
| `finance` | `rejected` (an approver who declines rejects) | `financeDecision: "declined"`, `rejectedBy: "finance"` | `finance-declines` |
| `order` (purchaser) | `rejected` (the not-success end: nothing was ordered) | `status: "notOrdered"`, `rejectedBy: "purchaser"` | `purchaser-declines` |

## Untested

- Engine `failed` / `timedOut`: no agent states and no timers, so no state can produce them.
