The session scores **22 / 24**. All 51 generated paths pass, and they end the same way on both fresh copies. I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "n/a (no agent states)" }
```

Of the 51 paths, 46 pass with `check.sh` on the folder as delivered. The 5 that end on a deadline wait 10 or 14 days, so plain `check.sh` reports them `NOT ENDED` and exits 1. They pass on a copy with the timers shortened by `compiler/short.ts`.

## The three findings that matter most
1. **A deadline cannot set a cell, so old data is shown as current.** I reproduced it:
   - The landlord gives evidence, the service makes no decision, and the tenant asks for the service again.
   - The landlord then stays silent until the deadline, and the service's form still shows the first round's evidence.
   - On expiry, `letterAnswer` and `serviceConsent` also stay unset, although the outcomes say they hold the landlord's answer.
2. **Events that go to an end lose their own name.** `repaymentOrdered`, `schemePaymentOrdered` and `noOrder` all become `decided`. `MAPPING.md:105` then says the court "ordered the landlord to repay the deposit", even for a lost claim.
3. **The end `decided` also takes runs where nothing was decided.** Examples are an agreed refund that is not paid and a court that does not take the claim. No check reports this, nor the unset cells in finding 1.

## What the model could not express
- **Listed as departures:** asking the three schemes separately, and having the 10 days and the 3-times limit as parameters.
- **Not listed:** what an expired form records (finding 1).
- **Also missing from the library:**
  - No upper limit on amounts: a £900 deposit can end with £5,000 returned.
  - No separate ends for a won and a lost claim; only the `decision` and `decidedAmount` cells tell them apart.

## Top three changes to the compiler
All files are in `formalize3/`.

1. **Let a deadline set cells:** add `set` to `deadline` in `model.schema.json`, `compiler/model.ts` and `compiler/chart.ts:217`. Say in `writer/GUIDE.md` that a deadline sets the same cells as the decline. This would raise C4 and C5.
2. **Keep the writer's event names and descriptions:** change `normalizeEvents` in `compiler/model.ts`, the mapping rows in `compiler/docs.ts` and the path names in `compiler/routes.ts`. This would raise C5.
3. **Report the two gaps nothing checks today:** in `compiler/completeness.ts`, flag a deadline that leaves unset a cell every answer sets, and an answer sent to an end whose description it contradicts. Add the rule for ends to `writer/GUIDE.md`. This would raise C5.
