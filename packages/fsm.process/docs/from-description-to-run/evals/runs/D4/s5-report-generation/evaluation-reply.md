D4 scores **22 / 24**, and the real-agent run (C9) **passes**. All 12 scripted paths pass on two fresh copies with identical results. The two lost points come from the route taken when a section can't be written.

```json
{ "scenario": "s5-report-generation", "iteration": "D4",
  "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 22, "C9": "pass" }
```

The C9 run made 8 agent calls and went through one real fix round. Its report was complete, with no appendix because no reviewer notes were left. The routes for final changes and for used-up fix rounds were not run with real agents.

## The three findings that matter most
1. **Failed sections are misreported.** The owner asked that an incomplete run say which section failed and why.
   - The model sends a failed writer to `notDrafted` and a failed reviewer to `notReviewed`, but neither end is in the compiled chart.
   - When I made the writer fail its checks, `incomplete.md` blamed the reviewer.
   - When an agent failed outright, the run ended `childFailed` with no `incomplete.md`.
2. **The one path that would have shown this was dropped.** The generated `incomplete` path never made a section fail, so it was discarded as speculative. The check still ended `check: ok`.
3. **The paths don't check what makes them distinct.** All 12 still pass with the notes appendix removed. They also all pass when every section is rewritten instead of only the named one. Cutting the fix rounds from two to one was caught.

## What the model could not express
`RESULT.md` declares no departures, and nothing the source asks for is missing. Two things the model states don't survive compilation:
- **End names:** a child process can't end under its own name when its agent fails or runs out of tries.
- **Reasons on reopened forms:** after an unknown section name or too many questions, the requester sees the same form with no explanation. `GUIDE.md` says the reason is shown.

## Top three changes
The files are under `alternatives/D-compiler/`. The first would have recovered the two lost points; the other two would have exposed the fault and strengthened the checks.
1. **`compiler/chart.ts` and `compiler/model.ts`:** send `checkFailed` under the name of the end it is routed to. Have `--check` refuse a `failed` route the engine can't rename, and any declared end no step reaches.
2. **`compiler/artifacts.ts` and `check.sh`:** make the first section really fail on this kind of path. Report a finding when the only path to a declared end is dropped.
3. **`compiler/simulate.ts` and `compiler/artifacts.ts`:** simulate the data the sections share, so paths can check the appendix and how many sections were rewritten.

After my own reruns and probes, I opened run D3's evaluation of this scenario to compare format, so I was not fully blind to earlier scores. No measurement here comes from it.

I wrote `evaluation.md` and `evaluation.json` into the work folder, with all seven findings. I changed nothing else in the repository and made no commits.
