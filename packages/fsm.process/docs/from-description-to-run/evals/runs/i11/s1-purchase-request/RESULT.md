# RESULT — Purchase requests → `PurchaseRequest`

## check.sh (`logs/check/summary.txt`)

```
PASS       boundary-1000-ordered (ordered)
PASS       finance-rejects (rejected)
PASS       large-ordered (ordered)
PASS       manager-declines (rejected)
PASS       manager-rejects (rejected)
PASS       order-blank-number (ordered)
PASS       order-declined (rejected)
PASS       request-blank-text (ordered)
PASS       requester-withdraws (rejected)
PASS       sendback-same-twice-rejected (rejected)
PASS       sendback-then-ordered (ordered)
PASS       sendback-without-question (ordered)
PASS       small-ordered (ordered)
```

13 paths, 13 PASS, no AMBIGUOUS. Runs it took: **2 validate** (one at step 2 with only P1 errors, one at step 4: `valid: PurchaseRequest`, no warnings) and **1 check.sh** on the work folder (plus one negative control on a scratch copy, outside the work folder, to confirm the `vars`/`forms` checks fail when wrong).

| Path | End | What it shows |
| --- | --- | --- |
| small-ordered | ordered | manager only, `Amount:small`, no Finance |
| boundary-1000-ordered | ordered | exactly 1000 EUR is not "above 1000": no Finance |
| large-ordered | ordered | 2400 EUR: Manager, then Finance approves |
| manager-rejects | rejected | `rejectedBy: manager` |
| manager-declines | rejected | manager declines the form = rejection (`managerDecision: declined`) |
| finance-rejects | rejected | manager approves, finance rejects (`rejectedBy: finance`) |
| sendback-then-ordered | ordered | send-back loop: requester sees the question and edits the pre-filled request; manager sees the edit |
| sendback-same-twice-rejected | rejected | the send-back loop with exactly the same question and unchanged resubmission twice (`visits Request 3, Manager 3`) |
| sendback-without-question | ordered | send back with a blank question twice → asked again (`unclear`), then approve |
| request-blank-text | ordered | blank item twice → asked again (`unusable`), then a usable request |
| requester-withdraws | rejected | requester declines → `Unfinished` → `rejected`, `status: withdrawn` |
| order-blank-number | ordered | blank order number twice → asked again, then recorded |
| order-declined | rejected | purchaser declines → `rejected`, `status: notOrdered` |

## Real agent (step 5b)

none: no agent states. Every step of the source is a person's form or a decision on data; ordering happens outside the run and is reported back by the purchaser (`orderNumber`). `logs/check/summary-claude.txt` does not exist for that reason.

## Outside resources and fakes

None. The ordering system is used by hand by the purchaser, who records the order number in a form (patterns.md: "a person who acts in an outside system and reports back"): no agent, no fake.

## Choices where the source is silent or ambiguous

- **Who orders**: the source says "whoever orders"; the form is addressed to a role named after the act, `purchaser`.
- **Who the manager is**: "their manager" → role `manager` (addressees are roles only; the engine cannot pick the requester's own manager).
- **"above 1000 euros"**: strictly greater; 1000 EUR exactly needs only the manager (path `boundary-1000-ordered`).
- **Currency**: the amount is a number in euros (`amountEur`), no currency field.
- **Approver declines a form** (manager or finance): read as a rejection (patterns.md), `managerDecision`/`financeDecision: "declined"` tells it apart. Tested for the manager (`manager-declines`); the finance decline takes the same transition and is **not tested by its own path**.
- **Requester declines** (on the first visit or after a send-back): a withdrawal, ending on the source's non-success end `rejected` with `status: "withdrawn"`.
- **Purchaser declines** the order form: the request is approved but not ordered; ends on `rejected` with `status: "notOrdered"` (the source's only non-success end; patterns.md). Nobody rejected it, so `rejectedBy` stays unset.
- **Send back without a question**: the source says "with a question", so a blank question is asked again (`unclear`).
- **Blank text** (item, reason, order number of only spaces): asked again; the schema already refuses empty strings and negative amounts.
- **Loops are unbounded**: the source gives no limit on send-back rounds; both are person-driven.
- **Finance after a send-back**: finance is only reached after the manager approves, so it is asked once per approval; a send-back always comes before finance.
- **Engine events** (`failed`, `timedOut`): no agent states or timeouts, so none are routed; `validate` gave no warning.
