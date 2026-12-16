# RESULT — Purchase requests → `Purchase`

## check.sh output (`logs/03-check.txt`, scripted stand-ins; no agent states in this process)

```
validate: ok; build: ok
PASS       boundary-1000-ordered (ordered)
PASS       finance-cancelled (cancelled)
PASS       finance-rejected (rejected)
PASS       large-ordered (ordered)
PASS       manager-cancelled (cancelled)
PASS       manager-rejected (rejected)
PASS       order-cancelled (cancelled)
PASS       requester-cancelled (cancelled)
PASS       sendback-edited-ordered (ordered)
PASS       sendback-unchanged-twice (rejected)
PASS       small-ordered (ordered)
```

Runs it took: **2 `validate`** (one chart-only with the expected P1s, one `valid: Purchase` with no warnings) and **1 `check.sh`** (all 11 PASS first time).

Routes worth noting (from `logs/check/<path>.txt`):
- `boundary-1000-ordered`: `Request > Approval > Manager > Route > Approved > Order` — 1000 € is not "above 1000", no Finance.
- `sendback-unchanged-twice`: `Request > Approval > Manager > Request > Approval > Manager > Request > Approval > Manager` — the same request resubmitted unchanged twice with the same question; the loop accepts it (rule 1 satisfied by `"required": false`).

## Real agent run

Not applicable: the source has no agent work (every step is a person's form or a data decision), so `check.sh <work> claude` would play nothing differently.

## Outside resources

None. The source assumes no repository, tracker or API. Placing the actual order happens outside the process; the process records the order number a person enters (`orderNumber`). The people (requester, manager, finance, purchasing) are form `addressee` roles.

## Ambiguities and decisions

| Source | Decision |
| --- | --- |
| "above 1000 euros" | strictly `> 1000`; exactly 1000 € goes manager-only (path `boundary-1000-ordered`). |
| "how much it costs (in euros)" | a single number `amountEur` ≥ 0; no currency choice. |
| "answers the question by editing the request" | the `Request` form is re-opened with the manager's question and the previous values in its message; the requester submits the full request again (forms cannot be pre-filled through `ctx.form` overrides). |
| "sends it back … with a question" with an empty question | the trigger uses "Please clarify the request." so the requester always sees a question. |
| Send-back loop limit | none: the source names none and a person drives it. |
| "whoever orders records the order number" | a person's form (`order`, role `purchasing`); not an agent, since ordering is outside the run. |
| A declined form (not in the source) | every declined form (requester, manager, finance, orderer) ends the request with `cancelled`, per patterns.md. |
| "when anyone rejects it" | manager and finance rejections both end on `rejected`; paths carry a `route` to tell them apart. |
