The session scores **20 / 24**, and C9 passes. That pass comes from running the CLI directly, because the skill's `check.sh` stopped the real-agent run early. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 20, "C9": "pass" }
```

- **C2:** all 13 generated paths pass on both copies and match, but none shows a draft with a blocking cycle. My own probe with a cycle was sent back correctly.
- **C4:** the chart has no composite, and the local ticket files are not declared as outputs of their branch or of the root.
- **C5:** one event joins two facts. The root outcome "else nothing is published" is false if publishing fails partway.
- **C6:** two output checks are too loose, and a retried publish is not shown which issues it already created.

## Findings that matter most
1. **`check.sh` stops real agents early.** `scripts/trace.mjs:282` ignores jobs with status `started`, so the run was cut off after 6 quiet seconds while the agent was still reading files. The same path run through the CLI ended `published`, with two correctly ordered and linked issues. Adding `started` to that list fixes it.
2. **Generated paths never test the content rules.** The "revised" paths only leave outputs out, and the quiz loop replays an identical draft after the user asks for a split.
3. **Checks can be weaker than the source without anyone noticing.** The source says a contract ticket waits for every migrate batch, but the check accepts any one. My probe that skipped a batch was published.

## What the model could not express
- **Declared departure:** local ticket files go to the run's shared data, not the user's repository.
- **Not declared:** the writer modelled a `Breakdown` phase (draft and quiz), and the compiler dissolved it.
- **Missing from the library:**
  - an end for partly published tickets
  - a check that a contract ticket waits for every migrate batch
  - a check that each issue has the right parent

## Top three compiler changes
Paths are under `alternatives/D-compiler/` unless noted.

1. **Add counter-examples and per-round examples** to outcomes, and have the generated paths play them. This would raise C2. Files: `model.schema.json`, `compiler/artifacts.ts`, `writer/GUIDE.md`.
2. **Keep a phase that holds a loop through a person.** This would raise C4. Files: `prunePhases` in `compiler/chart.ts`, with the same exception for the validator's D5 rule in `packages/fsm.process/src/definitions/scopes.ts`.
3. **Add guide rules for checks.** This would raise C6 and C5. File: `writer/GUIDE.md`.
   - "Every" must be written as `all()`, never `exists()`.
   - Records of outside effects are checked against every fact the brief asks for.
   - The root outcome must also hold when the run fails.
