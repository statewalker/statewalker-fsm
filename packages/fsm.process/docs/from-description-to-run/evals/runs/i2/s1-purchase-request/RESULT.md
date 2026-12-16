# RESULT — s1-purchase-request

Library: `processes/Purchase` (one process, no children). Mapping: `MAPPING.md`.

## check.sh output (`logs/03-check.txt`)

```
validate: ok; build: ok
PASS       boundary-1000-ordered (ordered)
PASS       finance-reject (reject)
PASS       large-ordered (ordered)
PASS       manager-reject (reject)
PASS       sendback-edited-ordered (ordered)
PASS       sendback-twice-unchanged-reject (reject)
PASS       sendback-unchanged-small-ordered (ordered)
PASS       small-ordered (ordered)
```

| Path | Covers |
| --- | --- |
| small-ordered | ≤ 1000 €: manager approves → ordered |
| boundary-1000-ordered | exactly 1000 €: manager only ("above" = strictly greater) |
| large-ordered | > 1000 €: manager + finance approve → ordered |
| manager-reject | end: the manager rejects |
| finance-reject | end: finance rejects after the manager approved |
| sendback-edited-ordered | loop: send back, the edit raises the amount over 1000 €, so finance is now needed |
| sendback-twice-unchanged-reject | loop repeated twice with the same question and an unchanged resubmission |
| sendback-unchanged-small-ordered | loop once with unchanged data, small amount |

## Attempts

- `validate`: 2 (1 after the chart: only P1 as expected; 1 after the code: `valid: Purchase`), plus the one inside check.sh.
- `check.sh`: 1 (all PASS first time).

## Ambiguities and decisions

1. "above 1000 euros" → strictly greater than 1000; 1000 € needs only the manager.
2. The send-back loop is unbounded (the source gives no limit).
3. After a send back the whole approval chain restarts: the manager reviews the edited request again, and the finance check is recomputed from the edited amount.
4. Declining a form (cancel) is not in the source; no cancel end was added, so a declined form leaves the run waiting.
5. "Whoever orders records the order number" → a person's form (`order`, role `buyer`); the order itself is placed outside the process.
6. The manager's question is shown in the requester's form message (with the current values), since a form cannot be pre-filled through `ctx.form` overrides.
