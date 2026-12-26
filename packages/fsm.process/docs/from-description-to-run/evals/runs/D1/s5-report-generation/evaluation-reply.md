The D1 library scores **21 / 24**, and the real-agent run (C9) passes. It is well built, but its generated tests skip the source's main loop. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 3, "C4": 3, "C5": 3, "C6": 2, "C7": 3, "C8": 3 }, "total": 21, "C9": "pass" }
```

- **C2:** the paths cover 3 of the 5 expected, and cancelling only in part. No path runs a section through two fix rounds. The one cancel path declines the brief, not the outline or the final approval. My own paths for these routes passed, so the gap is in the tests, not the chart.
- **C6:** one rule can never fire. When a section runs out of retries, the run ends `childFailed`, not `failed` as `MAPPING.md` and `RESULT.md` say.
- **C9:** the run ended `approved` after 18 agent calls ($0.67), with a complete 4,647-word report. Every review accepted first time, so the fix loop hasn't run with real agents.

## Three findings that matter most for the skill
1. **Loops inside spawned children go untested.** `check.sh` lists 12 of the `Section` process's 15 event routes as `unproved`, yet exits 0. It should fail, or say so plainly, when a loop limit from the source is never run.
2. **The paths miss real breakage.** I broke two behaviours on copies, and all 7 paths still passed each time:
   - Rewriting every section on a change request gave 24 children instead of 10.
   - Dropping the reviewer's remaining notes went unnoticed.
3. **The rules check misses the dead rule.** `scripts/cases.mjs` should only generate children whose status matches their end.

## What the model could not express
It declares no departures, and the library lacks nothing the source asks for. Three limits remain:
- The brief uses eight fixed question fields, because forms have no list field.
- One text carries the changes for all named sections.
- `spawn.missing` can't catch a failed child, and neither the schema nor the guide says so.

## Top three changes to the compiler
All files are under `alternatives/D-compiler/`.
1. **`compiler/routes.ts`, with `compiler/artifacts.ts`:** generate covering routes for spawned processes too, including their loop limits (raises C2).
2. **`compiler/routes.ts`:** generate one cancel path per form, not one per end. With the first change, C2 reaches 3.
3. **`compiler/model.ts` and `writer/GUIDE.md`:** reject a `spawn.missing` that can never fire, and let the model route `childFailed` (raises C6 to 3).

Adding child counts and file checks to the generated paths (`compiler/artifacts.ts`) wouldn't change the score, but it would catch both breakages above.
