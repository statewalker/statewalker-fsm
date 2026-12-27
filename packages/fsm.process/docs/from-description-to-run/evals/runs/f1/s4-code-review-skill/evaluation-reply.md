**The f1 session scores 22 out of 24, and C9 (the real-agent run) fails.** All 28 scripted paths pass on two fresh copies with identical traces. The real-agent path stopped at its first agent because the generated test repository has nothing to review.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "fail" }
```

- **C4 (2):** the primitives, the hierarchy and all six tier and effort settings fit. But every agent prompt tells the agent to claim an event that doesn't exist.
- **C5 (2):** some event names cover two different facts, and `TellFailure` promises to say why a step failed but can't.
- **C8 (3):** it took two compiles, one check and 380 s of machine time, with no dead end.

**C9:** `FAIL real-reviewed (expected reviewed, got emptyDiff)`. The `Pin` agent was right, because `git diff main...HEAD` really is empty in the fixture. I also ran two diagnostics that don't count towards C9:
- **Fixed point `HEAD~2`:** the run ended `reviewed`, with good reports on both axes. `FindSpecLocally` was not on that route, so no real agent has run it.
- **Missing repository:** the run ended `reviewFailed`, as it should.

## Three findings that matter most
1. **The fixture moves `main` onto the feature work.** A commit with no branch is compiled to `git checkout -B "main"`, so HEAD has no diff from `main`. The scripted stand-ins never touch the fixture, so no check caught it.
2. **The prompts name a missing event.** All six say "claim repositoryDown", but the compiler renamed that event to `reviewFailed` or `unreported` without updating the prompt text. In the missing-repository diagnostic, the agent noticed the mismatch and worked around it.
3. **The fixture's commit files land in the wrong folder.** They go to `repo/repo/src/`, which breaks an import. In the `HEAD~2` diagnostic, the Spec reviewer reported that as its worst issue.

## What the model could not express
- **Departure:** there is only one. When an agent step breaks down, the notice can't include the engine's own error.
- **Missing from the library:** nothing the source asks for is missing from the chart. However, no path tests a spec path passed by the user, the word limit, or the reviewers' retry loop.

## Top three changes to Formalize3
1. **`compiler/artifacts.ts`:** keep a commit with no branch on the current branch, and have the compile check reject a fixture with nothing to review. This should turn C9 into a pass.
2. **`compiler/model.ts`:** rename events in the prompt text and messages too. Someone's uncommitted edit in the working tree already does this; I haven't tested it.
3. **`writer/GUIDE.md`, with a check in `compiler/completeness.ts`:** ask for a separate example for each outcome that shares a text field. Today the bad-ref and empty-diff paths show the same notice.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits.
