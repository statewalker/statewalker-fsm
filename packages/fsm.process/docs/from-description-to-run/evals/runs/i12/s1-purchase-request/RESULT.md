# RESULT: Purchase requests → `PurchaseRequest`

## check.sh (logs/check/summary.txt)

```
PASS       boundary-1000 (ordered)
PASS       finance-declines (rejected)
PASS       finance-reject (rejected)
PASS       large-ordered (ordered)
PASS       manager-declines (rejected)
PASS       manager-reject (rejected)
PASS       not-ordered (rejected)
PASS       sendback-answered (ordered)
PASS       sendback-no-question (rejected)
PASS       sendback-unchanged (rejected)
PASS       small-ordered (ordered)
PASS       withdrawn-at-start (rejected)
```

| Path | End | What it shows |
| --- | --- | --- |
| small-ordered | ordered | 180 €: manager approves, no finance, order number recorded |
| boundary-1000 | ordered | exactly 1000 € is not "above 1000": no finance |
| large-ordered | ordered | 1000.01 €: manager, then finance approve, then ordered |
| sendback-answered | ordered | manager sends back with a question; requester edits; manager and finance approve |
| sendback-unchanged | rejected | the same request resubmitted unchanged twice, then the manager rejects (person-driven loop, unbounded) |
| sendback-no-question | rejected | send-back without a question asked again twice (asked until given), then a question; requester declines (withdrawn) |
| manager-reject | rejected | manager rejects (`rejectedBy: manager`) |
| finance-reject | rejected | finance rejects (`rejectedBy: finance`) |
| withdrawn-at-start | rejected | requester declines the first form (`status: withdrawn`) |
| manager-declines | rejected | manager declines the form = rejects |
| finance-declines | rejected | finance declines the form = rejects |
| not-ordered | rejected | purchaser declines the order form (`status: notOrdered`) |

## Real agent (step 5b)

none: no agent states. Every step is a person's form or a data decision, so there is no `logs/check/summary-claude.txt`.

## Runs it took

- `validate`: 2 direct runs (1: only P1 as expected after the chart; 2: `valid`), plus the one inside each `check.sh`.
- `check.sh`: 3 runs (1: 12 PASS, 1 AMBIGUOUS; 2: 12 PASS; 3: 12 PASS after a cosmetic message fix).

## Outside resources and fakes

- The ordering system / supplier: outside the run. The purchaser orders there and reports the order number through the `order` form (patterns.md, "A person who acts in an outside system and reports back"). No parameter, no fake.
- No other resource; no `fixtures/`.

## Roles

`requester`, `manager`, `finance`, and `purchaser` (the source's "whoever orders": a role named after the act).

## Where the source was ambiguous, and what I decided

1. **"above 1000 euros"**: strictly greater; 1000 € exactly needs only the manager (path `boundary-1000`).
2. **Who orders**: the source says "whoever orders"; a role `purchaser` gets the form.
3. **Send-back without a question**: the source says the manager sends it back *with a question*; a send-back whose question is empty or spaces is asked again (`unclear`, a note on the re-asked form).
4. **Number of send-back rounds**: the source sets no bound; the loop is driven by people and stays unbounded.
5. **Declines** (not in the source): the only non-success end is "rejected", so every decline ends there, told apart by variables: requester → `status: withdrawn`; manager/finance → `status: rejected`, `rejectedBy`, `*Decision: declined` (an approver who declines rejects); purchaser → `status: notOrdered` (someone could not go on).
6. **Amount validity**: the form takes any number ≥ 0 (euros); no currency conversion. A 0 € request is allowed (the source sets no minimum).
7. **What the requester edits after a send-back**: the requester "answers the question by editing the request": the `request` form reopens pre-filled with the previous request and shows the question; there is no separate answer field. The requester can resubmit unchanged (path `sendback-unchanged`).
8. **Finance comment**: the `approval` form allows a comment; nothing in the source uses it, so it is not stored.
