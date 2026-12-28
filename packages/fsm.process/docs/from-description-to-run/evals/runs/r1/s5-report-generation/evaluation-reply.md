**s5-report-generation scores 22/24 and C9 passes.** All 17 generated paths pass on two fresh copies with identical results. My extra runs, though, found two defects that end an ordinary run early.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 22, "C9": "pass" }
```

- **C5:** the step that names failed sections reuses the engine's `checkFailed` event, and the root outcome leaves out the failure ends.
- **C6:** the listed rules hold, but two generated expressions are wrong for ordinary input (findings 1 and 2).
- **C9:** the generated real-agent path ended `approved` with a sound report. No review asked for fixes, so it exercised no loop.

## Three findings that matter most
1. **A small change request can lose the whole report.**
   - After a change to one section, the `Frame` step must alter the introduction or conclusion, even when both still fit. It is refused three times and the run ends `checkFailed`.
   - I saw this with a real agent on an extra path (one outline send-back, one change to Costs) and reproduced it with a stand-in.
2. **Non-ASCII headings fail the run after the outline is approved.** With Cyrillic headings the run ends `failed` at the spawn: `"section-выгоды-v1" is not a job key`. No validator warns about it.
3. **The generated paths hide such defects.**
   - Stand-ins add a "Round 2" marker to `Frame`'s text, so it always differs.
   - The redone Costs section is identical to the old one, so no path shows new text replacing old.
   - An outline returned unchanged after a send-back is also accepted.

## What the model could not express
The model declares no departures, and nothing the source asks for is missing. Two limits go undeclared, both because form fields are flat:
- The requester types the headings to change instead of picking them.
- One change text serves all the named sections.

## Top three changes
The first two address C6 and the third C5. Paths are under `formalize3/`.
1. **`compiler/chart.ts` (`keptOf`/`evidenceOf`):** require changed text only when a send-back or the step's own check leads directly to the step.
2. **`compiler/chart.ts:1061`:** build spawn keys from the item's position, not from free text.
3. **`writer/GUIDE.md`, with a check in `compiler/model.ts`:** give a handled failure its own end and name it in the process outcome.

I wrote `evaluation.md` and `evaluation.json` (nine findings) into the work folder, changed nothing else in the repository and made no commits. There are no `FRICTION:` lines to quote, because the driver writes `LOG.md`.
