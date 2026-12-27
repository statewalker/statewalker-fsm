The session scores **21 / 24, and C9 fails**. All 117 scripted paths pass on both fresh copies, with identical results. The session's own real-agent path ended `handedOver` instead of `wontfix`.

```json
{ "scenario": "s3-triage-skill", "iteration": "m2",
  "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 21, "C9": "fail" }
```

**C9:** the generated path is more at fault than the chart. It tells the run to close a bug as "implemented", but the test repository really has that bug unfixed. `DraftPointer` had nothing true to point to, so it returned nothing and failed. I wrote a realistic path through the same chart, with a grilling loop, and it passed with 10 real agent calls. That doesn't change the C9 result.

## The three findings that matter most
1. **Real-agent path ignores the fixture:** the compiler takes each person's first answer, whatever the test repository shows. The scripted run hid this because its stand-in invents an implementation.
2. **`handover.md` can state false things (C5):**
   - In the real run it gave a success report as the cause of the stop.
   - After some failed checks it says `needs-triage` was applied when it never was. Six generated paths require that false text.
3. **A stage of the source is lost (C4):** the model declares "Apply the outcome" as a phase, but the compiler dissolves it by counting cells. Its nine steps sit loose at the root, and their agents lose the stage's context.

C3 loses a point because a refused unusual `wontfix` goes to `Settle` without `Verify`. The source wants the claim checked before any grilling.

## What the model could not express
- **Declared departures:**
  - A reporter's reply does not itself move an item back to `needs-triage`; the next run picks it up.
  - "Override at any time" becomes a new run, or another choice in a form.
- **Not declared:**
  - An item already in `needs-info` never gets the `needs-triage` label when it is triaged again.
  - Values can't be tied to one outcome, and values from a rejected answer are kept.
  - The writer can't say what people answer on the real-agent path.
  - The request can't vary by route: 64 of the 118 paths start from "Let's look at #42" but play a different kind of request.
- **PRs untested:** they are handled only in prompt text; no path or fake item is a PR.

## Top three changes to the compiler
All files are under `formalize3/`.

| Change | File | Would raise |
| --- | --- | --- |
| Take the real-agent path's answers from a field the writer fills to suit the fixture | `compiler/compile.ts`, with `compiler/routes.ts` and `model.schema.json` | C9 |
| Keep only the values of the accepted outcome, and say so in the prompts | `compiler/chart.ts`, with `compiler/artifacts.ts` | C5 |
| Keep a phase that quotes a stage of the source and writes the ends' results | `compiler/chart.ts` (`prunePhases`) | C4 |

`RESULT.md` also opens with "Verified" and the driver logged `formalized`, although no real-agent trial ran. `RESULT.md` only says so near the end.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
