# RESULT: s1-purchase-request → process `Purchase`

## check.sh (logs/check/summary.txt)

```
PASS       boundary-1000-ordered (ordered)
PASS       finance-rejected (rejected)
PASS       large-ordered (ordered)
PASS       manager-rejected (rejected)
PASS       manager-unclear (ordered)
PASS       order-declined (rejected)
PASS       order-unusable (ordered)
PASS       request-unusable (ordered)
PASS       request-withdrawn (rejected)
PASS       sendback-same-twice (rejected)
PASS       sendback-to-finance-ordered (ordered)
PASS       small-ordered (ordered)
```

No `AMBIGUOUS` line. 12 paths, 12 PASS.

## Real agent (step 5b)

none: no agent states. Every step of the source is a person's form (requester, manager, finance, purchaser) or a data decision (`AmountCheck`), so there is no `summary-claude.txt`.

## Effort

- `validate` runs: 2 standalone (`logs/01-validate-chart.txt`: only P1 as expected after step 2; `logs/02-validate-code.txt`: `valid: Purchase`), plus one inside each `check.sh` run.
- `check.sh` runs: 2 (`logs/03-check.txt`: 11/11 PASS; `logs/04-check.txt`: 12/12 PASS after adding `order-declined`).

## Outside resources

None needed as fakes. Ordering happens in an outside purchasing system; the person who orders reports the order number through the `order` form (patterns.md, "a person who acts in an outside system and reports back"). No fixtures.

## Paths

| Path | End | What it shows |
| --- | --- | --- |
| small-ordered | ordered | ≤ 1000 €, manager only, order number trimmed |
| boundary-1000-ordered | ordered | exactly 1000 € does not need finance ("above 1000") |
| large-ordered | ordered | > 1000 €: manager then finance |
| manager-rejected | rejected | manager rejects with a comment |
| finance-rejected | rejected | finance rejects after the manager approved |
| sendback-to-finance-ordered | ordered | send-back loop; the requester's edit raises the amount above 1000, so finance is asked; the question is shown in the re-opened, pre-filled form |
| sendback-same-twice | rejected | the person-driven loop with exactly the same question and the same unchanged request twice, then a reject |
| request-withdrawn | rejected | requester declines the form (`rejectedBy: requester`, `rejectAnswer: withdrawn`) |
| order-declined | rejected | purchaser declines the order form (`rejectedBy: purchaser`, `rejectAnswer: notOrdered`) |
| request-unusable | ordered | asked until given: item of spaces |
| manager-unclear | ordered | asked until given: send back with no question |
| order-unusable | ordered | asked until given: blank order number |

Declines not given their own path (they go the same way as a tested one, testing.md): the manager declining `review` and finance declining `finance` both send `reject` with `rejectAnswer: "declined"`, the same route as `manager-rejected` / `finance-rejected`.

## Decisions where the source was ambiguous or silent

- **Who orders**: the source says "whoever orders"; a role named after the act, `purchaser` (patterns.md).
- **Ends**: the source names two, ordered and rejected. The requester withdrawing (declining the form) and the purchaser declining the order fit no end; both go to `rejected`, the source's end that is not a success, with `rejectedBy` / `rejectAnswer` telling them apart (patterns.md, "cancel").
- **Manager / finance declining the form**: read as a rejection (an approver who declines rejects).
- **Send-back loop**: unbounded; the source sets no limit and a person drives it.
- **Finance after a send-back**: the route by amount is taken on the amount after the requester's edit (the manager approves the edited request, then `AmountCheck` reads it).
- **"above 1000 euros"**: strictly greater; 1000 € itself needs only the manager.
- **Amount**: a number, minimum 0.01 (schema); currency fixed to euros by the source, not asked.
- **What the manager sees**: the form's message shows the request (item, amount, reason); the requester's answer to a question is the edited request itself ("answers the question by editing the request"), so no separate answer field.
- **Blank text**: item, reason, question (on send back) and order number of only spaces are asked again (schemas cannot refuse spaces).
- **Known wart**: after an unusable request, the re-opened form says "Edit the request to answer: Say what you want to buy and why…", because the handler shows `previousReason` with one prefix for both a manager's question and the unusable-answer reason.
