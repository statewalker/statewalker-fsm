I scored the f2 purchase-request session **23 / 24**. All 12 generated paths pass on two fresh copies with identical traces, and the only point lost is on C5.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "n/a (no agent states)" }
```

**Expectations:** all are met, including sending back twice with the same question and an unchanged second edit. No generated path approves after a single send-back. I ran that case myself and it passes, as do edits that move the amount across 1000 in either direction.

**C5 lost a point:** the `Review` phase's outcome already holds after a send-back, so it doesn't say the review is finished. The description "The manager did not approve the request" is also true of a send-back.

**C8:** the session took 2 compiles, 1 check run and no repair rounds, with 74 s of machine time and $0.437.

## Three findings that matter most
1. **Prefilled values are not tested.** I removed the edit form's prefilled values and all 12 paths still passed. The other three faults I planted were caught: `>=` for `>`, the edited amount not saved, and the question not shown.
2. **Phase outcomes can be true too early.** Neither the writer's guide nor the checks caught this in `Review`.
3. **A form can only go to a role.** "Their manager" therefore became a declared departure.

One smaller finding is that the checker lists `FinanceReview:reask` as "unproved". The form refused both invalid answers I tried (no decision and an unknown one), so I don't think any answer can reach it.

## What the model could not express
- **The requester's own manager:** this is the only gap against the source. The library's charts also address roles only, but handler code can name a person through `ctx.form`'s `to`.
- **Nothing else is missing.** The compiler does send "requester gave up" and "order declined" as `rejected`. `RESULT.md` shows that rename but `MAPPING.md` does not.

## Top three changes
All files are under `formalize3/`. Only the second would have raised this score; the other two close a test gap and the departure.

| Change | File |
| --- | --- |
| Add each form's prefilled values to the generated path checks | `compiler/artifacts.ts` |
| Require a phase's outcome to be false while its loop is still going and true on every exit | `writer/GUIDE.md`, checked in `compiler/completeness.ts` |
| Let a form name a person from a parameter or cell | `model.schema.json` and `compiler/chart.ts` |

There were no `FRICTION:` lines to quote, because the driver writes `LOG.md`. I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits.
