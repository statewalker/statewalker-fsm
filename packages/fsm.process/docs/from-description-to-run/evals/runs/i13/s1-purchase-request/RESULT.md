# RESULT: s1-purchase-request

Process library: `processes/PurchaseRequest/` (one process, forms only). Mapping: `MAPPING.md`.

## check.sh (logs/check/summary.txt)

```
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       large-ordered (ordered)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       purchaser-declines (rejected)
PASS       requester-withdraws-after-sendback (rejected)
PASS       requester-withdraws (rejected)
PASS       sendback-blank-question (ordered)
PASS       sendback-ordered (ordered)
PASS       sendback-repeat-unchanged (ordered)
PASS       small-ordered (ordered)
PASS       threshold-exact-1000 (ordered)
```

13/13 PASS, no AMBIGUOUS line.

## Real agent (step 5b)

none: no agent states.

## Runs it took

- validate: 2 direct runs (1: P1 only, chart step done; 2: `valid:` with no warnings), plus the one each check.sh run does.
- check.sh: 2 runs (both 13/13 PASS; the second after pinning `visits` of Manager/Request on every path).

## Paths

| Path | End | Shows |
| --- | --- | --- |
| small-ordered | ordered | manager approves, 120 EUR, no finance |
| large-ordered | ordered | 2500 EUR: finance approves after the manager |
| threshold-exact-1000 | ordered | exactly 1000 EUR is not "above": no finance |
| sendback-ordered | ordered | send-back loop, requester lowers to 900 EUR, question shown on the edit form |
| sendback-repeat-unchanged | ordered | two identical rounds (same question, unchanged request) |
| sendback-blank-question | ordered | send back with a blank question asked again twice (asked until given) |
| manager-rejects | rejected | status rejectedByManager |
| finance-rejects | rejected | status rejectedByFinance |
| requester-withdraws | rejected | decline of the first request form: status withdrawn |
| requester-withdraws-after-sendback | rejected | decline of the edit form after a send-back |
| manager-declines | rejected | status managerDeclined |
| finance-declines | rejected | status financeDeclined |
| purchaser-declines | rejected | status notOrdered |

## Roles

requester, manager, finance, purchaser. "Whoever orders" is given to no one in the source: role `purchaser` (patterns.md).

## Outside resources and fakes

- The shop/supplier where the order is placed: outside the run. The purchaser orders there and records the order number in the `order` form. No fake (no agent or code touches it).
- Parameter `financeThresholdEur` (default 1000, the source's value).

## Ambiguities and decisions

- **"above 1000 euros"**: strictly greater; 1000 goes without finance (path threshold-exact-1000).
- **"answers the question by editing the request"**: the edit is the answer; no separate answer field. The form re-opens pre-filled with the question in its message. An unchanged resubmission is accepted (the manager sees it again).
- **Send-back loop**: unbounded (person-driven, no limit in the source).
- **Send back with no question**: asked again with a note (the source says "with a question").
- **Declines** (every form can be declined; the source has only "ordered" and "rejected"): requester → `rejected` with status `withdrawn`; manager and finance → `rejected` (an approver who declines rejects), status `managerDeclined` / `financeDeclined`; purchaser → `rejected`, status `notOrdered` (the only non-success end, though nobody rejected it).
- **Finance "approval" form**: a `reject` answer and a form decline both end `rejected`, told apart by `status`.
- **Ordering itself**: out of run; only the order number is recorded.
- **Engine failed/timedOut**: no agent, no timers: no route drawn, none needed by validate; untested (no state can fail honestly).
- Order number of spaces only: the schema's minLength 1 accepts it; the trigger trims but does not re-ask (untested).
