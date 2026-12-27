The library scores **21 of 24**. All 96 generated paths pass on both of my fresh copies, and the two copies give identical results. C9 does not apply because the process has no agent states. `evaluation.md` and `evaluation.json` are in the work folder. I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "n/a" }
```

**How the rerun went:** a plain `check.sh` on this folder cannot pass, because three paths wait for real deadlines (a 2027 date, 21 days and 7 days). I ran those three with shortened timers, as the session's driver does. The other 93 ran on the library's own timers.

## Findings that matter most
1. **The default interest rates are never tested.** Every generated answer to an interest form fills in the optional contract rate. I changed both default rates from 8% to 80%, and all 21 paths that answer an interest form still passed. The rules themselves are right: 12 extra paths I wrote match the guide's worked examples, recovery charges and fee boundaries.
2. **A payment cannot be recorded while the claim is disputed.** From the questionnaire to the appeal decision, the business has no "they paid" answer. The run also ends the same way for a lost case as for a judgment with nothing left to collect.
3. **The chart is flat after the claim is made.** The root has 22 children, 19 of them single steps, so response, mediation and hearing have no phase. No check flagged it.

A smaller fault: `owed` keeps its old amount after enforcement succeeds. One run ends `paid` with 599 still owed.

## What the model could not express
- **Declared as departures:**
  - payment at any moment;
  - interest that keeps building after the claim is worked out;
  - working out lateness from real dates, so the business types in a number of days.
- **Not declared:** separate "lost" and "settled" ends, which the expectations ask for. The source names only three ends, and the expert chose to end a lost claim as no longer collectable.
- **Listed only as an assumption:** an estimated commercial debt gets no statutory interest or fixed recovery charge.

## Top three changes to Formalize3
1. **`compiler/artifacts.ts` (`baseAnswer`):** leave an optional field empty when it has no example. Generate one extra path with it filled in.
2. **`model.schema.json` (`cancel`), with `compiler/chart.ts` and `writer/GUIDE.md`:** allow several stops at any point, so that "paid" can be offered beside "given up".
3. **`compiler/completeness.ts` (the `no-phase` check) and `writer/GUIDE.md`:** flag a process with many steps outside any phase. Tell the writer to ask whether losing the case and failing to collect are separate ends.
