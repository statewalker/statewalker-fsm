# RESULT: s1-purchase-request → `PurchaseRequest`

Library: `processes/PurchaseRequest/` (one process, no children, no agent states). Mapping and goals: `MAPPING.md`.

## check.sh (`logs/check/summary.txt`)

```
validate: ok; build: ok
PASS       bad-amount (ordered)
PASS       empty-order-number (ordered)
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       large-finance-ordered (ordered)
PASS       limit-1000-ordered (ordered)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       purchaser-declines (rejected)
PASS       requester-withdraws (rejected)
PASS       sendback-no-question (ordered)
PASS       sendback-raised-amount (ordered)
PASS       sendback-same-twice (ordered)
PASS       small-ordered (ordered)
PASS       withdraw-after-sendback (rejected)
```

15/15 PASS, no AMBIGUOUS line.

| Path | What it covers |
| --- | --- |
| small-ordered | ≤ 1000 €: manager approves, ordered, no finance |
| limit-1000-ordered | exactly 1000 €: "above 1000" is strict, no finance |
| large-finance-ordered | > 1000 €: manager then finance approve, ordered |
| manager-rejects | end `rejected` by the manager |
| finance-rejects | end `rejected` by finance after the manager approved |
| sendback-raised-amount | send-back loop; the edited form shows the question; the edit raises the amount above 1000 so finance is now asked |
| sendback-same-twice | the person-driven loop with exactly the same question and an unchanged resubmission twice; the third form is pre-filled with the request |
| sendback-no-question | send back with no question → manager asked again (asked until given) |
| bad-amount | amount 0 → requester asked again (asked until given) |
| empty-order-number | blank order number → purchaser asked again (asked until given) |
| requester-withdraws | requester declines the first form → `rejected`, `status: withdrawn` |
| withdraw-after-sendback | requester declines the edit after a send-back → `rejected`, `status: withdrawn` |
| manager-declines | manager declines the form → rejects (`managerDecision: declined`) |
| finance-declines | finance declines the form → rejects (`financeDecision: declined`) |
| purchaser-declines | purchaser declines the order form → `rejected`, `status: notOrdered` |

## Real agent (step 5b)

none: no agent states.

## Runs it took

- `validate`: 2 direct runs (chart only: P1 as expected; with code: `valid:` first time) plus one inside each `check.sh`.
- `check.sh`: 3 runs: full (15/15 PASS), one deliberate negative sanity path (`zz-sanity`, a wrong `vars`/`route` check, FAIL as intended, path deleted afterwards; its summary is `logs/check/summary-some.txt`), full again after tightening one `forms` check (15/15 PASS).

## Outside resources

| Resource | Handling | Fake |
| --- | --- | --- |
| The ordering system (shop/supplier) | outside the run: the purchaser orders there and reports the order number through the `order` form | none needed (a person's form) |

## Ambiguities in the source and what I decided

- **Who orders** ("whoever orders"): a role named after the act, `purchaser`, addressed by the `order` form.
- **Who the manager / finance are**: roles `manager` and `finance` (addressees); the source names no person.
- **"Above 1000 euros"**: strictly greater than 1000 (`limit-1000-ordered` pins 1000 € → no finance).
- **Send-back loop bound**: the source gives none; the loop is person-driven, so it stays unbounded.
- **A send-back re-enters the manager first** even when the edited amount now crosses 1000 €: then finance is asked after the manager again (`sendback-raised-amount`).
- **Declines** (every form can be declined): an approver (manager, finance) who declines rejects (`rejected`, `status: rejected`, `managerDecision`/`financeDecision: declined`). The requester declining and the purchaser declining fit no end the source names; both go to the source's non-success end `rejected` with `status: withdrawn` / `notOrdered` and `rejectedBy: requester` / `purchaser`.
- **Finance "do not send requests back"**: finance's form is an `approval` (approve/reject only).
- **Unusable answers** (no item, no reason, amount not a number above 0; a send-back with no question; an empty order number): asked again with a note ("asked until given"), not an end.
- **Ends**: both ends are root events: `ordered` (carries `orderNumber`, `status: ordered`) and `rejected` (carries `status`, `rejectedBy`). All rejection routes go through one pass-through leaf `Rejected`.

## Untested / not applicable

- No `failed`/`childFailed`/`timedOut` routes: no agent, no child, no timer; `validate` raised no M1/M6 warning.
