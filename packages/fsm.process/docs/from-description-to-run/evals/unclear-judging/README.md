# Does a judge decide unclear cases better when it explains itself?

2026-12-29. The [earlier test](../supervisor-reasoning/README.md) had explicit rules only. Here 24 cases need judgement (`items.mjs`): 8 meet their criterion, 8 do not though they look as if they did, and in 8 the criterion settles nothing, so the owner must decide. The right answers were written before the first run. A judge gives the verdict alone (`plain`), with one or two sentences after it (`explain`), or after quoting the words that decide (`cite`). Three rounds each, so 72 verdicts.

| right verdicts | small tier | normal tier |
| --- | --- | --- |
| cases that say "nothing says which counts", of 72 | plain 68, explain 69, cite 71 | plain 70, explain 71, cite 71 |
| the same without these hints, of 69 | plain 67, explain 64, cite 63 | plain 66, explain 61, cite 65 |

**Result: no gain.** With hints all are near the top; without them the verdict alone was best on both tiers. The gaps are small and the same 24 cases repeat, so this does not prove that explaining harms. What it does show: do not ask for explanations to get better verdicts. Ask for them where a person or the writer must act on the verdict.

**The third answer works.** Judges answered `open` in 140 of 144 unsettled verdicts with hints and 124 of 144 without, and in only 6 of 540 settled ones. We did not test judges without this answer.

Limits: one author wrote cases and answers. Without its note, case `p8` is truly unsettled, so it is left out of the second row. The second round was planned after the first was seen.

Run: `HINTS=no node run.mjs <model> <plain|explain|cite> <rep> <outDir>`.
