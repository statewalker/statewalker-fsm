# RESULT

Every path passed (`verified`: true). The library is one process, `PurchaseRequest`, which ends `ordered` or `rejected`.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       decline-fill-in (rejected)
PASS       decline-order (rejected)
PASS       finance-rejected (rejected)
PASS       ordered-finance (ordered)
PASS       ordered (ordered)
PASS       repeat-question (rejected)
PASS       withdraw-at-question (rejected)
```

## Paths

| path | end | route |
| --- | --- | --- |
| `decline-fill-in` | `rejected` | the requester declines the first form |
| `decline-order` | `rejected` | approved within the threshold, then the purchaser declines |
| `finance-rejected` | `rejected` | above the threshold, finance rejects |
| `ordered-finance` | `ordered` | sent back and answered, then approved by manager and finance, ordered |
| `ordered` | `ordered` | approved within the threshold, ordered |
| `repeat-question` | `rejected` | sent back and answered, then the manager rejects |
| `withdraw-at-question` | `rejected` | sent back, the requester declines to answer |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| cast:who-orders | Who orders an approved request and records the order number? | A separate purchaser role. The text only says "whoever orders records the order number" and names nobody, so keep it a role of its own; any person, including the requester or someone in finance, can be given that role. | assume | expert |
| cast:managers-own-request | Anyone on the team can ask, so who reviews the request when the requester is a manager or has no manager? | The requester's own manager, as for anyone else. The text says "Anyone on the team can ask" and "Their manager reviews the request", with no exception for managers. That nobody approves their own request is common practice, not text. The text does not cover someone with no manager; no special path is needed for that, just assume everyone has a manager assigned. | fact | expert |
| states:decline-after:Order | When whoever orders declines to order a request that was already approved, how does the request end? | rejected: the same end as a refusal by the manager or finance. The text gives only two ends: "A request ends when it is ordered or when anyone rejects it." "Anyone" includes whoever orders. | fact | expert |
| gap:decline-after-approval:Order | A decline at "Order the approved request and record the order number." ends the work as rejected, the end of ManagerReview's refusal, though ManagerReview and every step after it let the work through. Is that rejected, or another end (the work stopped after its approvals)? | rejected. The text gives only two ends, "when it is ordered or when anyone rejects it", so a decline at ordering is a rejection even though the approvals were given; no separate end is needed. | fact | expert |

No question is left open.

### Assumptions

- `cast:who-orders`: the purchaser is a separate role, because the source says "whoever orders" and names nobody. Anyone, including the requester or someone in finance, can be given that role.
- Everyone has a manager assigned (stated within the answer to `cast:managers-own-request`): the source does not cover someone with no manager, so no path handles it.

## Outside resources and fakes

None. The process uses no outside system, so there are no fixtures and no fakes. Every step is a person's form or a decision from data.

## Ambiguities and decisions

- Who orders: a separate `purchaser` role (`cast:who-orders`).
- A manager's own request: it goes to that person's manager, like anyone else's (`cast:managers-own-request`). The library has no rule of its own that stops someone approving their own request.
- A purchaser declining an approved request: it ends `rejected`, because the source gives only two ends (`states:decline-after:Order`, `gap:decline-after-approval:Order`).
- A declined form: at every person's step it is read as a rejection and ends `rejected`. This includes the requester declining to fill in or answer.
- "Above 1000 euros": exactly 1000 does not need finance. The threshold is the parameter `financeThresholdEur` (default 1000).
- Sent-back loop: the source sets no limit, so it has none.
- An edited request: the manager reviews it again, and the threshold is applied to the edited amount.

## Coverage

`logs/coverage.json` lists no `untaken` pair: each `state:event` pair is taken by some path. It lists no agent states and no `real-*` paths.

Untested: the coverage counts `state:event` pairs, not input values or every combination of routes. No run with real people answering the forms is part of this result.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier (`byTier`) | by effort (`byEffort`) | code lines (triggers, handlers, coded stand-ins) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `PurchaseRequest` | 6 | 13 | 10 | 0 | 0 | none | none | 0 (0, 0, 0) |

No residue is listed.

## Next step

None for agents: the process has no agent states and no `real-*` path.

## Files

- `MAPPING.md`, `RESULT.md`
- `processes/PurchaseRequest/`: `process.fsm.json`, `process.json`
- `paths/`: `decline-fill-in.json`, `decline-order.json`, `finance-rejected.json`, `ordered-finance.json`, `ordered.json`, `repeat-question.json`, `withdraw-at-question.json`
- `logs/`: `chart-texts.json`, `code-size.json`, `coverage.json`, `mapping.txt`, `merge.json`, `residue.json`, `validate.txt`
- `logs/check/`: `summary.txt`, `exit.txt`, and a `<path>.trace.json` for each of the seven paths
