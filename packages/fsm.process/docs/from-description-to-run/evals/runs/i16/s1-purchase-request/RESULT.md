# RESULT: Purchase requests (eval i16, s1)

Process library: `processes/PurchaseRequest/` (one flat chart: `Request` → `Manager` → `Amount` → [`Finance`] → `Order`). No agent, no child, no wait, no outside system.

## logs/check/summary.txt

```
PASS       at-limit-blank-order (ordered)
PASS       blank-request (ordered)
PASS       finance-declines (rejected)
PASS       finance-rejects (rejected)
PASS       large-ordered (ordered)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       purchaser-declines (rejected)
PASS       requester-declines (rejected)
PASS       sendback-twice (ordered)
PASS       small-ordered (ordered)
```

No `AMBIGUOUS`, no `MAPPING.md lacks` line.

## logs/check/summary-claude.txt

none: no agent states (step 5b does not apply).

## Runs

- `validate`: 4 (chart only: P1 ×5 as expected; with code: valid; before each check.sh: valid). `check.sh` also validates on each of its runs.
- `check.sh`: 2 (both 11/11 PASS; the second after adding the `financeLimitEur` row to MAPPING.md and this report).

## Outside resources

None. Ordering happens outside the run: the purchaser orders and records the order number on a form (people.md: a person acting in an outside system and reporting back: a form, no agent, no fake).

## Ambiguities and decisions

- **Who orders** ("whoever orders records the order number"): an assumed role `purchaser` (people.md: a step given to no one gets a role named after the act).
- **"above 1000 euros"**: strictly above; exactly 1000 goes straight to ordering (`at-limit-blank-order`). The limit is the parameter `financeLimitEur` (default 1000).
- **"Once approved"** vs "finance must also approve after the manager does": for an amount above 1000, the manager's approval alone is not "approved"; the more specific sentence wins (`large-ordered`, `finance-rejects`, `sendback-twice`).
- **Send-back loop**: unbounded (the source names no limit); the requester can leave it by declining. The edited request is re-read on each round, so an edit that raises the amount above 1000 sends it to finance (`sendback-twice`: 900 → 1250).
- **A send-back without a question**: still sent back, with "Say what to change." as the message (the requester can always edit).
- **Declines** (every form can be declined). The source has one non-success end, "rejected"; every decline goes there, `status` telling them apart:
  - the manager or finance declining their form: an approver's decline rejects, `status: "declined"` (paths `manager-declines`, `finance-declines`);
  - the requester declining (first ask, a re-ask or a send-back): `status: "withdrawn"` (path `requester-declines`, after a send-back; a decline on the first form or a re-ask ends alike);
  - the purchaser declining the order form: `status: "withdrawn"` (path `purchaser-declines`); the end is "rejected" though nobody rejected (people.md: "even when that end names an act nobody did").
  - A rejection by the manager or finance has `status: "rejected"` (`manager-rejects`, `finance-rejects`).
- **Blank text** (spaces pass `minLength`): item or reason blank re-asks `Request` with a note (`blank-request`), a blank order number re-asks `Order` (`at-limit-blank-order`); unbounded, leavable by declining.
- **Finance's reject comment**: kept in the form answer only; the source asks nothing of it.
