**D2 / s4-code-review-skill scores 23 / 24, and C9 (the real-agent run) fails.** The process library is sound. C9 fails because the compiler generates a broken `fixtures/setup.sh`.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "fail" }
```

- **Scripted paths:** all 15 pass on two fresh copies, with the same routes, child counts and files.
- **C9:** `real-reported` was expected to end `reported` but ended `fixedPointUnresolved`. `setup.sh` stops with `Syntax error: "&&" unexpected`, so the repository under review never becomes a git repository.
- **C9 with the script repaired:** in a scratch copy where I fixed only that syntax, the same path passes. All five agent states ran with Claude, and the review was accurate. This is a diagnosis and doesn't change the score.
- **C4 lost a point:** the Standards reviewer's prompt includes the full spec, though the source keeps the two axes apart. `CodeReview` is also nine flat steps with no phases. Every agent state's tier and effort fit its work.

## Findings that matter most for the skill
1. **`scripts/check.sh` ignores a failing `setup.sh`.** The error was in the logs, yet every scripted path passed and the pipeline printed `check: ok`. It should fail the path when setup fails.
2. **One child's data reaches the other child.** `specText` is an input of the `Review` state, so the engine shows it to both reviewers. The writer's guide should warn about this, and a check should flag it.
3. **The path checks miss what matters.**
   - No path runs the "one reviewer failed" route, which carries one of the expert's two answers. My own probe of it passed.
   - `review.md` is checked only for two fixed headings.

## What the model could not express
The model declares no departures, and I found nothing the source asks for that the library lacks. Two limits do show:
- A spawn can't keep one item's data out of the other children's context.
- Generated file checks can only test headings.

## Top three compiler changes
Paths are under `alternatives/D-compiler/`.
1. **`compiler/artifacts.ts`:** generate a valid `setup.sh`, and have `check.sh` there run it once. With this fix alone, C9 passed in my rerun.
2. **`writer/GUIDE.md`, with a warning in `compiler/compile.ts`:** keep per-item data with its own item, and group steps that share data into phases. This targets the lost C4 point.
3. **`compiler/routes.ts` and `compiler/simulate.ts`:** add a path for each child failure end, and check file content rather than headings. This would not have raised the score, but it would test the expert's answer. I found no third change that would have raised it.

`evaluation.md` and `evaluation.json` are in the work folder with the full evidence and all eight findings. I changed nothing else in the repository and made no commits.
