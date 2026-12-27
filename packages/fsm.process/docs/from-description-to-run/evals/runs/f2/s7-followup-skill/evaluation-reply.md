**s7-followup-skill, f2 (Formalize3): 22 / 24, C9 fail.** I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "fail" }
```

- **Scripted paths:** all 48 pass on both fresh copies, with the same ends, routes, child counts and final files.
- **Effort (C8):** 2 compiles, 1 check, no dead ends; 515 s machine time and $1.97.
- **C9:** the real-agent path cannot end `resolved` as expected. The `acme/cli` lane ended `waitingOnHuman`, and `resolved` needs every lane resolved.
    - **I stopped this run early**, after about 9 minutes, because the result was settled. The gate, release and hand-off were never reached with real agents.
    - **Cause:** the fakes, not the agents. `acme/cli` is not a git repository, and the fake `gh` always reports head `4f2a9c1d7b`, never the commit the agent pushed.

## Three findings that matter most
1. **A missing value merges a release that must stay open (high).** `OpenVersion` need not return `newPackages`, and `MergePath` treats its absence as "no new packages". With the value removed, the brand-new-package path ended `resolved` instead of `waitingOnHuman`.
2. **The fakes cannot support a real run (high).** This is the C9 cause above, and it blocks any honest `Fix` step.
3. **The previous issue's `verdict.md` reaches the next issue's `Judge` (medium).** The file is never cleared, and `Judge` is not told to ignore it.

The path checks also miss what is passed between steps. I combined a wrong release reason, a wrong branch for every lane and an ignored branch answer from the human, and all 48 paths still passed.

## What the model could not express
**Declared departures:**
- Holding a higher layer's merges until the lower layers are released.
- One agent per batch, which is not needed here because each step is a fresh agent.
- Lanes and reviewers as background subagents; the engine runs them as steps.
- Asking the same reviewer to reproduce a fix. The request waits for a next pass, and after a merge decision there is none.

**Not declared:**
- A file that is valid for only one issue in the loop.
- A report to the human when every issue is set aside. That end writes no file, though the root outcome promises `report.md`.

## Top three compiler, schema or guide changes
These are the ones that would have raised the score. All are under `formalize3/`:
1. **`compiler/completeness.ts`:** report a decision that reads an optional value when its absence leads to the outside effect (C4).
2. **`model.schema.json`, with `compiler/chart.ts`:** let a loop name the variables and files to clear for each new item (C4).
3. **`compiler/completeness.ts`:** check any file named in an outcome against every end and against the files actually written (C5).

To fix C9, let `model.schema.json` and `compiler/artifacts.ts` support several git folders per fake and report the pushed branch's real head. `writer/GUIDE.md` should then explain it.
