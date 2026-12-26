**D1 on s4-code-review-skill scores 22 / 24, and C9 fails.** I reran all nine scripted paths on two fresh copies. They all pass, and the two copies' outputs are identical.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "fail" }
```

**C9:** the real-agent path expected `reviewed` but ended `emptyDiff`, and the agent was right. The generated fixture repository has a single commit on `main`, and the path reviews changes since `main`, so there is nothing to review. In a separate diagnostic copy I moved the code change to a second commit on a branch. The same path then passed, with all five agent states run by Claude. That run doesn't count towards the score.

## Three findings that matter most
1. **Tracker instruction in every prompt (C3, C4).** Every prompt for an agent with `Bash` says the issue tracker is reached with `gh`, and to "write nothing and return no event" if it can't be.
   - This contradicts `FindSpec`'s own brief, which falls through to the next spec source.
   - In the diagnostic run both reviewers fetched issue #45. The Standards reviewer therefore read the spec, which the two separate contexts exist to prevent.
2. **The git fixture has no history (C9).** The delivered real-agent path can never reach its expected end.
3. **The path checks are weak.** I changed the process so the Spec review runs even after the user says there is no spec, and all nine paths still passed. No path checks the number of children, the `axes` variable or the text of `review.md`. The "spec not found" stand-in also still writes a full `spec.md`.

## What the model could not express
`RESULT.md` declares no departures, and no stage, decision or end the source requires is missing. Three limits of the model went unrecorded:
- which step uses an outside system
- a git fixture with more than one commit or a branch
- the expected child count or composed file text on a generated path

## Top three changes
Files are under `alternatives/D-compiler/`.

| Change | Files | Would raise |
| --- | --- | --- |
| Add a list of outside systems per agent step, print the tracker line only for those steps, and name a proper outcome for when the system is unreachable | `compiler/artifacts.ts` (`promptOf`), `model.schema.json` | C3, C4 |
| Let the git fixture take several commits with branches, and tell the writer to put the reviewed change after the fixed point | `model.schema.json` (`fake.git`), `compiler/artifacts.ts` (`fixtures`), `writer/GUIDE.md` | C9 |
| Add child counts and phrases from the composed files to each generated path, and have stand-ins write only the files their outcome requires | `compiler/artifacts.ts` (`generatePaths`, `outcomeRow`) | No score directly; makes the C2 passes meaningful |

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits.
