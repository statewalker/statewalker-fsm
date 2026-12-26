**D3 / s6-to-tickets-skill scores 21 / 24, and C9 fails.** `evaluation.md` and `evaluation.json` are in the work folder. I changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "fail" }
```

- **C2 (2):** all 20 scripted paths pass on both copies, but no path has a cyclic draft. My probes show the chart does catch one: it goes back to the agent, and three in a row end at `checkFailed`.
- **C4 (2, borderline 1):** the primitives, tiers and efforts all fit. The chart has no composites, though, and agents are not given their start parameters as inputs.
- **C5 (2):** several outcomes describe routing instead of a checkable fact. The root's "else nothing is published" is untrue if issue publishing stops half-way.

## C9: real agent
- **The prescribed run failed because of the library.** The first agent read `reference` as null and ended the run at `referenceUnreadable`. That happened in 1 of my 5 runs of the shipped library.
- **The skill's checker stopped two of those runs.** It treated a working agent call at `Draft` as idle.
- **With that bug patched in a scratch copy, the other two reached `published`.** Issues were labelled, linked and created blockers first, and the parent issue was not edited or closed.

## Findings that matter most for the skill
1. **The checker kills healthy real-agent runs.** `scripts/trace.mjs:282` does not count the engine's `started` status as work; add it.
2. **Agents are not shown their start parameters.** The prompt says "Inputs: none" and points to `read_data`, which cannot look one up by name.
3. **The paths miss what makes this process distinct.** None checks a cycle, the contents of the ticket files, or feedback changing a draft. The check still prints `check: ok`.

## What the model could not express
- **Declared departures, both acceptable:**
  - Ticket files go to the run's shared data, not the repository.
  - Ticket files are written in parallel, with their numbers carrying the order.
- **Not declared:**
  - start parameters as agent inputs
  - a deliberately bad stand-in answer
  - a different answer per round
  - a record of issues created before a failure

## Top three compiler changes
All paths are under `alternatives/D-compiler/`.
1. **`compiler/chart.ts:334-335`**: add the start parameters a step reads to its inputs, and drop the `read_data` wording in `compiler/artifacts.ts:17`. This targets the C4 gap and the C9 failure.
2. **`model.schema.json`**: allow bad examples and one example per visit. Play them from `compiler/artifacts.ts:76`, and ask for them in `writer/GUIDE.md`. This would have raised C2.
3. **`compiler/simulate.ts`**: check the files that children write, and make `check.sh` treat `NEEDED` lines as findings.
