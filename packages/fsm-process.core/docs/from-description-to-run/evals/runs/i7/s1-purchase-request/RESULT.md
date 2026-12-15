# Result: Purchase requests → `PurchaseRequest`

Library: `processes/PurchaseRequest/` (one process, no children). Mapping and goals: `MAPPING.md`.

## check.sh (scripted, `logs/check/summary.txt`)

```
validate: ok; build: ok
PASS       boundary-1000-ordered (ordered)
PASS       decline-finance (reject)
PASS       decline-order (reject)
PASS       decline-request (reject)
PASS       decline-review (reject)
PASS       finance-reject (reject)
PASS       large-ordered (ordered)
PASS       manager-reject (reject)
PASS       sendback-no-question (ordered)
PASS       sendback-to-finance-ordered (ordered)
PASS       sendback-unchanged-ordered (ordered)
PASS       sendback-unchanged-reject (reject)
PASS       small-ordered (ordered)
NOTE       large-ordered: vars status holds on every path ending ordered: it records the end's result, it does not tell this path apart
NOTE       sendback-no-question: vars status holds on every path ending ordered: it records the end's result, it does not tell this path apart
NOTE       sendback-to-finance-ordered: vars status holds on every path ending ordered: it records the end's result, it does not tell this path apart
NOTE       small-ordered: vars status holds on every path ending ordered: it records the end's result, it does not tell this path apart
```

13/13 PASS, no AMBIGUOUS. The NOTE lines are the end's result (`status: "ordered"`), checked on purpose on every route into `ordered`; each of those paths is told apart by its route/visits.

## Real agent (step 5b)

none: no agent states. Every step of the source is a person's form or a decision from data, so there is no `summary-claude.txt`.

## Runs it took

- `validate`: 2 standalone (chart only: P1 only, as step 2 expects; with code: `valid:`), plus one inside each `check.sh`.
- `check.sh`: 2 (both all-PASS; the second added `sendback-unchanged-ordered`).

## Outside resources

- The ordering / supplier system: not modelled. "Whoever orders" acts there and records the order number in the `order` form (patterns.md: a person who acts in an outside system and reports back). No fake.
- No repository, tracker or files.

## Untested

- Schema limits of the forms (`amountEur` minimum 0.01, non-empty `item`, `reason`, `orderNumber`): enforced by the form schema, no path answers outside them.
- No `failed` / `timedOut` routes: there is no agent and no timer; an engine `failed` would only come from a code error.

## Ambiguities in the source and what I decided

| Source | Decision |
| --- | --- |
| "sends it back to the requester with a question" — what if the manager picks send-back with no question? | A send-back with an empty question is unusable: the review form is asked again with a note (`Manager:unusable` → `Manager`). Path `sendback-no-question`. |
| "answers the question by editing the request" | No separate answer field: the requester's `request` form is reopened pre-filled with the previous request and the question as its message; the answer is the edit. |
| "When the amount is above 1000 euros" | Strictly `> 1000`; exactly 1000 goes without finance (path `boundary-1000-ordered`). The amount is re-checked after every send-back (an edit can cross the limit: `sendback-to-finance-ordered`). |
| Send-back loop has no bound | Left unbounded (a person drives it); tested with unchanged resubmissions (`sendback-unchanged-*`). |
| "A request ends when it is ordered or when anyone rejects it." | Two root ends: `ordered` and `reject`. `status` says who: `ordered`, `rejectedByManager`, `rejectedByFinance`, `withdrawn`, `notOrdered`. |
| Declined forms (not in the source) | Manager or finance declining = rejecting (an approver who declines rejects). The requester declining = withdrawn → `reject` with `status: "withdrawn"`. Whoever orders declining (cannot place the order) → `reject` with `status: "notOrdered"` (fits no named end; the non-success end). |
| "whoever orders" (no role named) | Addressed to role `purchaser`. Requester, manager and finance asks are addressed to roles `requester`, `manager`, `finance`; "their manager" cannot be bound to a specific person (addressees are roles only). |
| "Finance … do not send requests back" | Finance's form is an `approval` (approve / reject only). |
