The model scores **21 of 24**, and the **real-agent run (C9) fails**. All 74 scripted paths pass on both copies, with identical results. The real run ended `waitingOnHuman` where its path expects `resolved`. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "fail" }
```

The core lane worked with real agents: both `acme/core` issues were fixed with tests, gated and merged. The run still missed its end for four reasons:
- **Layer order:** the gate held `acme/web#21`, which needed no fix, because the process documents say lower layers land and release first.
- **Blocked core release:** the core version pull request was never refreshed, so nothing was released.
- **Stale web release:** the gate refused `acme/web#30`, because its changelog says 2.0.1 but `package.json` says 2.0.0.
- **Root label:** `FlagRoot` was refused three times, because the fake GitHub returns the whole command line as the label's name.

## The three findings that matter most
1. **A blocked release is recorded as "nothing to release".** `Release/HandBackVersion` has no event for a version pull request that isn't ready. The agent wrote "NOT RELEASED, NEEDS A HUMAN" but could only send `noVersion`. The core release got no entry of its own on the waiting list; with clean lanes, the run would have ended `resolved`.
2. **The layer order conflicts with the parallel lanes.** Core is released only after every lane has ended, so a gate that follows the documents can never clear a higher layer. This was declared as a departure, but the owner was never asked about it and the gate was never told.
3. **The generated hand-off paths contradict their own data.** In all 37 paths ending `waitingOnHuman`, `FlagRoot` reports nothing to flag while `waiting.md` holds items. No path shows a non-empty list leading to `ready-for-human`. The rules also let a Wayfinder ticket be labelled.

A smaller gap is that the gate's `cleared` rule lets a high-severity finding merge unfixed, against the model's own fake rubric.

## What the model could not express
- **Declared:**
  - Long lanes are not split into batches, which is right here because each issue gets a fresh agent call.
  - Only releases are ordered by layer, not merges.
  - No path can play a failed child.
- **Not declared:**
  - A version pull request that exists but is blocked has no route.
  - Nothing ties an agent's answer to data the run already holds.
  - Issues filed by `Gate/Fix` and `Release/WatchPublish` never reach the hand-off.

## Top three changes to Formalize3
1. **`formalize3/compiler/completeness.ts`, with the rule in `formalize3/writer/GUIDE.md`:**
   - Require a "did not come" outcome on every agent step that waits for an outside state.
   - Check agent outcomes against the data that already decides them.
2. **`formalize3/writer/GUIDE.md`, departures:**
   - Ask the owner when a stated order also covers work that starts all at once.
   - Put the answer in the brief of every agent that can block on it.
3. **`formalize3/compiler/artifacts.ts` and `formalize3/model.schema.json`, for the fakes:**
   - Leave the fake checkouts on `main`.
   - Let a merge refresh the version branch.
   - Number created issues separately.
   - Store a label's value rather than the command line.

One finding is for the skill itself: `check.sh` prints five false "no path takes this branch" lines. `spawnsOf` in `paths-needed.mjs` follows only direct children, so it misses `Gate`, a grandchild of `Followup`.
