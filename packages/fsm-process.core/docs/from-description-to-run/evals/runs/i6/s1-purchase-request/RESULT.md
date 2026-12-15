# RESULT — Purchase requests → `processes/Purchase`

## check.sh (`logs/check/summary.txt`)

```
PASS       boundary-1000 (ordered)
PASS       finance-declined (reject)
PASS       finance-rejects (reject)
PASS       large-ordered (ordered)
PASS       manager-declined (reject)
PASS       manager-rejects (reject)
PASS       order-declined (reject)
PASS       request-declined (reject)
PASS       sendback-no-question (reject)
PASS       sendback-unchanged (ordered)
PASS       sendback (ordered)
PASS       small-ordered (ordered)
```

`validate: ok; build: ok` before the runs (`logs/check/validate.txt`: `valid: Purchase`, no warnings). No `AMBIGUOUS`, no `VACUOUS`.

## Real agent (step 5b)

none: no agent states. Every step of the source is a person's form or a data decision; the ordering is done by a person in an outside system and recorded in the `order` form (patterns.md).

## Effort

- `validate`: 2 runs (1st: only the expected P1 "no trigger" errors after the chart; 2nd: `valid:`), plus the one inside each `check.sh`.
- `check.sh`: 2 runs (1st: 12/12 PASS, 1 AMBIGUOUS — `manager-rejects` also passed on `sendback-no-question`; fixed by pinning `visits` on every reject path; 2nd: 12/12 PASS, clean).

## Paths

| Path | End | What it shows |
| --- | --- | --- |
| small-ordered | ordered | 80 EUR: manager approves, no finance, order number recorded |
| boundary-1000 | ordered | exactly 1000 EUR is not "above 1000": no finance |
| large-ordered | ordered | 2400 EUR: manager then finance approve |
| manager-rejects | reject | manager rejects |
| finance-rejects | reject | manager approves, finance rejects |
| sendback | ordered | send-back loop: the question is shown, the request is edited and pre-filled, manager approves |
| sendback-unchanged | ordered | send-back loop twice with an unchanged request (rule 1: outputs optional) |
| sendback-no-question | reject | "send back" without a question is asked again (`unusable`), then reject |
| request-declined | reject | requester declines the form (withdraws) |
| manager-declined | reject | manager declines the form |
| finance-declined | reject | finance declines the form |
| order-declined | reject | purchaser declines to order |

Untested: none (no agent states, so no `timedOut`/`failed` routes).

## Outside resources and fakes

- The purchasing system (where the order is placed): outside the run. The person who orders acts there and records the order number in the `order` form (role `purchaser`). No parameter, no fake, no `fixtures/`.

## Where the source was ambiguous, and what I decided

1. **Requester declines the request form** — the source names only two ends ("ordered", "anyone rejects it"). Decided: it ends on `reject` (the requester rejects their own request), `requestStatus: "declined"`. No new `cancelled` end (patterns.md: a new end only when the source names none).
2. **Purchaser declines the order form** — after approval, the source assumes the order happens. Decided: `reject` (the request is not ordered; "rejected" is the only other end), `orderStatus: "declined"`.
3. **Manager / finance decline the form** — an approver who declines rejects (patterns.md): `reject`, decision variable `declined`.
4. **"above 1000 euros"** — strictly greater: 1000 EUR goes without finance (`boundary-1000`).
5. **Send back without a question** — the source says the manager sends it back "with a question"; the form is flat, so the question is optional in the schema. Decided: the trigger asks the manager again (`unusable`, a loop back to `Manager`) with the reason in the form's message.
6. **No limit on send-back rounds** — the source gives none; a person drives the loop and can always approve, reject or decline, so it stays unbounded.
7. **Who orders** — "whoever orders": modelled as role `purchaser`.
8. **Finance after a send-back** — finance only sees requests after the manager approves, and does not send back, so a send-back always restarts at the manager (`Approval` re-entered from `Manager`).
9. The manager's second `review` form repeats their own earlier question in its message (`previousReason` reaches the state that sent it): kept, as a reminder of what was asked.
