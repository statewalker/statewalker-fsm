# RESULT — Purchase requests (eval i5 s1-purchase-request)

Library: `processes/Purchase` (one process, 6 leaves, one composite `Approval`). Mapping: `MAPPING.md`.

## check.sh (scripted; `logs/check/summary.txt`)

```
PASS       at-limit-ordered (ordered)
PASS       finance-declines (reject)
PASS       finance-reject (reject)
PASS       large-ordered (ordered)
PASS       manager-declines (reject)
PASS       manager-reject (reject)
PASS       order-declined (cancelled)
PASS       sendback-ordered (ordered)
PASS       sendback-unchanged (reject)
PASS       small-ordered (ordered)
PASS       withdrawn (withdrawn)
```

## Real agent (step 5b)

none: no agent states. Every step is a person's form or a decision from data; no `summary-claude.txt`.

## Effort

- validate runs: 2 (first: only P1 as expected after step 2; second: `valid: Purchase`, no warnings) + 1 inside check.sh.
- check.sh runs: 1 (11/11 PASS first time).

## Outside resources and fakes

None. "Whoever orders records the order number" is a person's form (`order`, addressee role `purchasing`) that records `orderNumber`; the ordering system itself is outside the process. No fixtures.

## Where the source was ambiguous, and what I decided

- **Declined forms** (source silent): requester declines → end `withdrawn`; manager or finance declines → `reject` (an approver who will not act does not approve; `managerDecision`/`financeDecision` = `declined`); orderer declines → end `cancelled`. `withdrawn` and `cancelled` are ends the source does not name.
- **"above 1000 euros"**: strictly greater; exactly 1000 € goes without finance (path `at-limit-ordered`).
- **Send-back loop**: unbounded (the source sets no limit; a person drives it). After a send-back the request form reopens pre-filled with the manager's question as its message; the edited request goes back to the manager, and finance is asked again only after the manager approves again.
- **Send back without a question**: the trigger substitutes a fixed message so the requester always sees a reason.
- **Who rejected**: one root end `reject` for both rejections; `rejectedBy` (`manager` / `finance`) tells them apart.
- **Roles**: requester, manager, finance, purchasing as form addressee roles (the engine has roles only).

## Untested

No `timedOut` routes exist (no agent states, no timers).
