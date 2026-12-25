# RESULT: s1-purchase-request

Library: `processes/PurchaseRequest/` (one process, forms and code only).

## check.sh (logs/check/summary.txt)

```
PASS       finance-rejects (rejected)
PASS       large-ordered (ordered)
PASS       manager-rejects (rejected)
PASS       manager-unclear (ordered)
PASS       order-blank (ordered)
PASS       requester-withdraws (rejected)
PASS       sendback-twice (ordered)
PASS       small-ordered (ordered)
```

No AMBIGUOUS line.

## Real agent (step 5b)

none: no agent states.

## Runs it took

- validate: 3 runs (01: P1 only, as step 2 expects; 02: valid with warning P11, handler of Request read `question` undeclared; 03: valid, no warnings). check.sh ran validate once more inside its single run.
- check.sh: 1 run, all 8 paths PASS.

## Outside resources

- The ordering system / supplier: outside the run. The purchaser orders there and reports the order number in the `order` form (patterns.md: a person acting in an outside system reports back). No fake.

## Ambiguities and decisions

- "above 1000 euros": strictly greater; 1000.00 needs no finance (path `small-ordered` uses exactly 1000).
- Currency: amounts are entered in euros (`amountEur`, minimum 0.01); no conversion.
- "whoever orders": a role `purchaser`, named after the act (the source names nobody).
- Send-back loop: unbounded (the source sets no limit; a person drives it).
- Send-back with no question: asked again (`unclear`) with a note: the source says it is sent back "with a question".
- Blank order number (spaces only): asked again (`blank`).
- Request fields of only spaces: not trimmed or re-asked (`minLength: 1` only); the manager sees and can send it back.
- One end name for every rejection: `rejected` (manager, finance, and the pass-through `Abandoned` for declines), with `status` and `rejectedBy` telling them apart.
- Declines (one non-success end in the source, so all go to `rejected`):
  - requester declines `request` → `Abandoned` → `rejected`, status `withdrawn`, rejectedBy `requester` (path `requester-withdraws`);
  - manager declines `managerReview` → `rejected`, managerDecision `declined`, rejectedBy `manager` (not run: same end as the path above);
  - finance declines `financeReview` → `rejected`, financeDecision `declined`, rejectedBy `finance` (not run);
  - purchaser declines `order` → `Abandoned` → `rejected`, status `notOrdered`, rejectedBy `purchaser` (not run). The source has no "not ordered" end; taken as the non-success end per patterns.md.
- `failed` / `timedOut`: none routed (no agent state, no timeout).
- Finance's approval form may carry a `comment` with a reject; it is not stored (the source asks for none).
