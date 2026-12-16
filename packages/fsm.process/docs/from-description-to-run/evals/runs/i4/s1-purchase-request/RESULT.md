# Result: Purchase requests → `Purchase`

Library: `processes/Purchase` (one process; composite `Approval` with `Manager`, `Route`, `Finance`, `Approved`). Mapping and goals: `MAPPING.md`.

## check.sh (logs/check/summary.txt)

```
validate: ok; build: ok
PASS       boundary-1000 (ordered)
PASS       finance-declined (cancelled)
PASS       finance-reject (reject)
PASS       large-ordered (ordered)
PASS       manager-declined (cancelled)
PASS       manager-reject (reject)
PASS       order-declined (cancelled)
PASS       request-declined (cancelled)
PASS       sendback-no-question (ordered)
PASS       sendback-ordered (ordered)
PASS       sendback-unchanged-twice (reject)
PASS       small-ordered (ordered)
```

12 / 12 paths PASS, no AMBIGUOUS line. Ends covered: `ordered` (small, boundary 1000, large, after send-back, after an unusable send-back), `reject` (manager, finance, after a send-back loop repeated with unchanged data), `cancelled` (one decline per form: Request, Manager, Finance, Order).

## Real agent (step 5b)

Not applicable: the process has no agent states (every step is a person's form or a data decision), so there is nothing for a real agent to play.

## Effort

- `validate` runs: 2 standalone (`logs/01-validate.txt`: only P1, as step 2 expects; `logs/02-validate.txt`: valid) + 3 inside `check.sh`.
- `check.sh` runs: 3 (`logs/03-check.txt`: 12 PASS + 1 AMBIGUOUS; `04`: all PASS; `05`: all PASS after removing a route step that the checker never evaluates).

## Outside resources

None. Ordering happens outside the process; the process only records the order number the orderer types in. No fixtures.

## Ambiguities in the source and what I decided

- "above 1000 euros" — strictly greater: exactly 1000 EUR needs only the manager (path `boundary-1000`).
- Declining a form is not mentioned — each decline (requester, manager, finance, orderer) ends the request `cancelled` (patterns.md default).
- "sends it back with a question" with no question given — returned to the manager (`unusable`, loop) so the requester never gets a send-back without a question.
- Who finance and the orderer are — form addressee roles `finance` and `orderer`; requester and manager as roles `requester`, `manager`.
- The send-back loop has no limit in the source — left unbounded (a person drives it).
- A request edited after a send-back may cross 1000 EUR — routing uses the current amount after each manager approval (path `sendback-ordered`: 900 → 1450 EUR goes to finance).
