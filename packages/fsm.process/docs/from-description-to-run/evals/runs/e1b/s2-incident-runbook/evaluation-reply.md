The e1b session scores **22 / 24**, and **C9 passes**. I reran everything on fresh copies and wrote `evaluation.md` and `evaluation.json` into the work folder; nothing else in the repository changed.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 | **22** | pass |

- **Paths:** 25 of 28 pass in the library as delivered. The other 3 wait on the real 15-minute timers; they pass in copies with shortened timers, and `RESULT.md` explains this.
- **Reproducibility:** the 28 traces match between the two copies once ids and times are normalised.
- **Real agent:** the session's own path ended `resolved`. So did an extra path I added with one rediagnosis, and the second diagnosis used the engineer's reason.
- **Do the checks catch faults?** Yes: I broke the chart in three ways, and the paths caught each one. The weak spot is `diagnosis.md`, where every path checks only the same three headings.
- **Agent tiers:** `Diagnose` and `DraftPostmortem` are both normal/medium, which fits their work.

## Findings that matter most
1. **The postmortem is not declared as an output (high).** The model exports `postmortem.md`, but the compiler ignores `exports` and nothing reports it. The file is written, but the process does not declare it to its caller.
2. **The postmortem check is too weak (medium).** Any non-empty text passes. The writer's guide forbids this, but nothing enforces it.
3. **`check.sh` handles long timers badly (medium).** It waits 300 s for each path whose timer cannot fire, then reports a sound library as failed. This is the only one of the three in the skill's own files (`scripts/check.sh`).

## What the model could not express
- **One particular person:** it cannot address a form to the engineer who acknowledged. Later forms go to both engineers and name the right one, so the other could still answer. This is recorded as a departure.
- **Telling the manager:** escalation only writes `escalation.md`; no step notifies the engineering manager. This is not recorded as a departure, and the source does not clearly ask for it.

## Top three changes to raise the score
1. **`formalize3/compiler/chart.ts`:** include the model's `exports` in the root's outputs (C4, C5).
2. **`formalize3/compiler/completeness.ts`:** report any agent-written file that has neither headings nor a check (C5).
3. **`formalize3/compiler/chart.ts`:** stop sending "DraftPostmortem gave no result" as `resolved`; give it its own event (C5).

The compiler has changed since this run. Recompiling the same model gives identical paths and nearly the same chart, and changes 1 and 2 still apply.
