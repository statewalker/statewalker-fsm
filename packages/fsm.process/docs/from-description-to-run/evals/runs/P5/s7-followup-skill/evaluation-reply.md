The evaluation is finished: `evaluation.md` and `evaluation.json` are in the work folder. I changed nothing else in the repository and made no commits.

```json
{ "scenario": "s7-followup-skill", "iteration": "P5",
  "scores": { "C1": 3, "C2": 1, "C3": 2, "C4": 1, "C5": 2, "C6": 2, "C7": 3, "C8": 0 },
  "total": 14, "C9": "fail" }
```

- **C2:** All 11 paths pass on both copies, with identical traces. They cover only 5 of the 10 expected ends and tests. Missing are the waiting-on-human end, two lanes at once, a critical finding re-verified, the three-pass limit and a brand-new package. I reached all five with my own stand-in rows, so the chart supports them.
- **C8:** There were 13 `compile.ts --check` runs, and the rubric gives 0 above 10.
- **C9:** The real-agent run ended `waitingOnHuman` instead of `resolved`. The fake repository has no remote, so the agent could not push, and the Gate never ran. The report it produced was honest: nothing was merged.

## The three findings that matter most
1. **A failed gate can end as success.** When the Judge agent fails in the only lane, the run still ends `resolved` with "Nothing is waiting on you". Neither issue is listed as unfinished, because the join accepts a child that ended `childFailed`.
2. **The generated paths miss the hard routes.** The compiler built a path for the waiting end, then dropped it because the child's agents played their default rows. The run was still marked "verified".
3. **The checkout path is doubled between the root and its children.** The real agent returned an absolute path, and the root put the workspace folder in front of it. Every child got a folder that does not exist.

## What the model could not express
- **Declared, with reasons:**
  - Releases start only after every lane ends.
  - Lanes are not split into batches.
  - Waits sit inside agent steps.
  - The three-review limit is fixed.
  - An issue that needs a lower layer's release waits for a later run.
  - A new branch name is asked for in the report.
- **Not declared:**
  - The gate runs in the lane, not the parent.
  - A failed child has no recovery.
  - A run with nothing to resolve writes no report.

## Boundary faults
- **Parameter:** the doubled `checkout` path.
- **End:** the root treats a lane's `childFailed` as "ended".
- **Shared files:** a Gate or Release that fails its checks writes no waiting file. The human then gets no step, or is pointed to steps that don't exist.
- **Split decision:** a release that waits is listed twice, once by Release and once by the root.

## Top three changes
All three are under `alternatives/D-compiler/`:
1. **`compiler/chart.ts` (lines 153–162):** never let a join accept a child that ended `failed`, `childFailed` or `checkFailed`.
2. **`compiler/artifacts.ts` (about line 299):** write stand-in rows for the child's own route, cover the child processes' branches and loop limits, and use two items for parallel spawns.
3. **`supervisor/GUIDE.md` and `supervisor/prompts/part.md`:** check the format of values that cross a boundary, and give every step that acts on an outside system a "could not" outcome.
