# RESULT — Purchase requests → `PurchaseRequest`

Library: `processes/PurchaseRequest` (6 leaves: Fill, ManagerReview, Revise, CheckAmount, FinanceReview, Order). `validate`: `valid: PurchaseRequest`.

`FSM="node <repo>/packages/fsm-process.core/scripts/cli.mjs"`; every run: `(sleep 20; echo quit) | $FSM run PurchaseRequest --library processes --answers paths/<path>.json --home .home/<path>`

| Path | Route (forms answered) | Expected end | Actual end | Log |
| --- | --- | --- | --- | --- |
| small-approve-ordered (120 EUR) | Fill → ManagerReview → Order | `ordered` | `ended (ordered)` | logs/07 |
| large-finance-approve-ordered (2400 EUR) | Fill → ManagerReview → FinanceReview → Order | `ordered` | `ended (ordered)` | logs/08 |
| manager-reject | Fill → ManagerReview | `reject` | `ended (reject)` | logs/09 |
| large-finance-reject (5000 EUR) | Fill → ManagerReview → FinanceReview | `reject` | `ended (reject)` | logs/12 |
| sendback-then-approve-ordered (loop; 1100 → 450 EUR) | Fill → ManagerReview → Revise → ManagerReview → Order | `ordered` | `ended (ordered)` | logs/11 |

No parallel paths (no children), so no `inspect` of children was needed.

## Attempts

- validate: 3 (chart only → 6× P1 as expected; with code → valid; after the outputs fix → valid).
- run: 8 (2 failed with `ended (failed)`: "declared outputs did not change: question"; 1 produced no output when run in parallel with others; 5 passed).

## Ambiguities in the source and what I decided

- "above 1000 euros": strictly `amount > 1000`; 1000 exactly skips finance.
- Amount checked after each manager approval, so an amount edited during a send-back decides the route (the loop path drops 1100 → 450 and skips finance).
- The manager's question is the loop's `facts.reason` (shown in the Revise form) and the variable `question`; the requester's answer is the variable `answer`, shown to the manager on the next review.
- "whoever orders": addressed to a role `buyer` (not named by the source).
- No limit on send-back rounds and no deadlines: the source names none; the manager's approve/reject exits the loop.
- Both rejections end the run with the same event `reject` ("when anyone rejects it"); `managerDecision` / `financeDecision` say who.
- Finance's rejection comment is kept in `financeDecision`; the manager's form has no comment field for reject (the source asks for none).
