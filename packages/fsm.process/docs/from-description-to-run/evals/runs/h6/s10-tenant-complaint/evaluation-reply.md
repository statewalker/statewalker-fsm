The s10-tenant-complaint library scores **21 / 24**, and the real-agent run (C9) passes. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "pass" }
```

**How I reran it**
- **Paths:** all 61 pass on two fresh copies, and their traces are byte-identical.
- **Shortened timers:** those copies used the compiler's own shortened timers (`short.ts`). On the library as delivered, paths wait on real 10 to 60 day timers. I stopped that first plain run after about ten minutes, with 4 paths reported: 1 passed and 3 had not ended.
- **Library as delivered:** I did not run all 61 paths on it. Six that need no timer passed there.
- **C9:** `real-as-given` ended `settled` as expected, also with the waits shortened. The summary is neutral and the record matches the agreed terms. `DraftEarlyRecord` was not run by a real agent.

**The three findings that matter most**
1. **A withdrawal just stops the run.** No closing file is written, and a landlord who was already notified is not told, though the source asks for both. I confirmed this with a probe.
2. **The right to withdraw can be lost by one click.** A tenant who declines the withdraw form while the landlord has 30 days to answer is not offered it again in that step. When asked for the missing lease, declining means withdrawing, but the form doesn't say so.
3. **Nothing checks that the summary suggests no outcome.** The source forbids it, but the rule only tests the headings and that a sent-back text changed.

**What the model could not express**
- Any step after a cancel, such as the closing file or the notice to the landlord.
- A deadline length read from a parameter: changing `reviewDays` or `answerDays` changes only the letters.
- Offering a declined cancel again without restarting the step's timer.
- A cancel during an agent's work: it waits for the next step that waits.
- Today's date: the registry has to type it.

**Top three changes to Formalize3**
1. Let `cancel` lead to steps, not only to an end: `model.schema.json`, with `compiler/chart.ts` and `writer/GUIDE.md`. This would raise C3 and C5.
2. Offer the cancel again after a decline, and say in the form what declining does: `compiler/chart.ts`. This would raise C4.
3. Require a check and a counter-example for every prohibition in the source: `writer/GUIDE.md`, with a finding in `compiler/completeness.ts`. This would raise C4.
