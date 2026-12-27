**P4 / s5-report-generation: 23 / 24, C9 pass.** Both fresh copies ran all 13 generated paths to the expected ends, with identical child counts and final files.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 2 }, "total": 23, "C9": "pass" }
```

- **C8:** it lost its point for 5 validate attempts, plus one path that was dropped with "cause not found".
- **C9:** the real run made six agent calls and all passed first time. The report was correct, but no fix round or change request came up.

## Three findings that matter most
1. **Generated paths barely check child data (high).**
   - The path for changes to one section has no child-count check, so respawning every section would also pass.
   - The fix-rounds path never checks the notes or the appendix.
   - The Draft stand-in returns the same text for every section and visit.
   - I read the outputs myself and the behaviour is right, but the paths don't prove it.
2. **A route in the model is ignored but reported as done (medium).** The model sends a failed child to the end `failed`, and `RESULT.md` says so. The chart actually ends `childFailed`.
3. **The dropped `check-failed` path was the generator's fault (medium).** It creates no agent rows for a child that stops short. I added a malformed draft for one section, and the run ended `checkFailed` as intended.

A smaller defect: asking for changes to sections "1, 9" redoes section 1 and silently ignores the nonexistent 9.

## What the model could not express
The model lists no departures, and the library lacks nothing the source asks for. Two limits appear only as assumptions:
- Requested changes are one text shared by all the named sections.
- The model has no field for checking data inside a child process.

## Top three changes to D
All paths are under `alternatives/D-compiler/`.
1. **`compiler/artifacts.ts`:** count children even when a spawn has `skipIf`, vary the agent samples by section and visit, and check the last draft, notes and appendix in the report.
2. **`compiler/model.ts`:** stop `normalizeEvents` renaming events the engine itself sends. Either refuse such a route in `--check` or compile a real one.
3. **`compiler/artifacts.ts`:** generate the first child's agent rows on the route where it stops short.

None of these would clearly raise the score. The third removes C8's loose end, but 5 validate attempts still score 2. The first two would let the generated paths support C2 and C3 without an evaluator reading the outputs.

`evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.
