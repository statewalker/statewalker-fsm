**D1 s7-followup-skill scores 11 / 24, and C9 fails.** The library validates and builds, but none of its 7 generated paths starts.

```json
{ "C1": 3, "C2": 0, "C3": 1, "C4": 1, "C5": 2, "C6": 2, "C7": 1, "C8": 1 }
```

**C9:** as delivered, `real-resolved` stops with `parameters.request is required`. I added the parameter on a copy, and it then ended `failed` at `Collect`, the first agent state. The `gh` fake answers every `issue view` with issue #12, so the agent found no follow-ups. The other 18 agent states never ran with a real agent.

I ran the paths with the layer check off, because `check.sh` stops at a rule finding before any path runs. I also shortened the per-path limit, since the CLI refuses each path at once.

## Three findings that matter most
1. **Paths lack a required parameter.** The compiler leaves out `request`, although the model gives an example value for it. With it added on a copy, all 7 paths pass, identically on two fresh copies.
2. **One stopped lane cancels the others.**
   - The parent moves on at the first lane that waits on the human, and the other lanes' issues are lost. The source says only that lane stops.
   - In one probe, a failed lane still ended the run as `resolved`, with "Waiting on human: Nothing."
   - A failed release hangs the run. The rule layer had reported that gap, and it was left unfixed.
3. **No path tests what happens inside a lane or a release.** The re-check after a critical fix, the three-pass limit and the brand-new package have no path. My probes show the pass limit and the first-publish hold do work.

These are all compiler faults. The one finding against the skill itself is `check.sh`: when the CLI refuses to start, it waits out the full limit (300 s by default) and then blames a slow agent or trigger.

## What the model could not express
- **Recorded as departures:**
  - a wait on CI or the publish job with nobody to answer
  - order between parallel children
  - resuming an issue once a lower layer is released
  - batches as separate agents
- **Not recorded:**
  - The gate runs inside the lane, though the source gives it to the parent.
  - The model cannot say "wait for every child, then route by how each ended".

## Top three compiler changes
All three are under `alternatives/D-compiler/`.

1. **`compiler/artifacts.ts:178`**: fill every required root parameter from its example, and fail the compile if one is still missing.
2. **`compiler/chart.ts:147-151`**, with `model.schema.json` and `writer/GUIDE.md`: wait for all children before routing, and always route failed ones to a failure end. I tested the waiting part on a copy, and both lanes then finished.
3. **`compiler/routes.ts:81-85`**, with `artifacts.ts`: generate paths that enter each child's branches and loop limits.

I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits. There were no `FRICTION:` lines to quote, as this run has no session log of that kind.
