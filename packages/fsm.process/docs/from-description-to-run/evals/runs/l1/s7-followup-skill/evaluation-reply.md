**s7-followup-skill scores 18 / 24, and the real-agent run (C9) passes.** `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 2, "C8": 2 }, "total": 18, "C9": "pass" }
```

- **C9:** `real-as-given` ended `resolved` in about 22 minutes. Both lanes ran at once, three issues were merged, and `@acme/core 1.4.1` and `@acme/ui 2.0.3` were released against the fake GitHub and npm. The reviewers found real fail-open bugs, which were fixed before merging. No critical finding came up, so this run did not exercise re-verification.
- **C2:** 6 of the 8 expected cases are covered. The missing two are a critical fix that is re-verified and cleared, and the three-pass limit. "All merged and released" is shown only by the real-agent path.
- **C7:** 67 of 68 scripted paths matched across the two copies. The other one stalled once, then passed 13 reruns out of 13.

## The three findings that matter most
1. **The compiler breaks its own test answers.** It adds a "Round N" line to the end of the stand-in `verdict.md`, and Judge's check then refuses the file.
   - No scripted path ever takes a plain merge, the three-pass limit, or the `ready-for-human` label. `RESULT.md` blames the model's examples.
   - In scratch copies without that line, a direct merge, a re-verified critical fix and the three-pass limit all worked.
2. **The scripted success paths show almost nothing.** In `resolved` and `as-given`, every issue is "claimed by another session" and nothing is released. No scripted path has both a merge and a release.
3. **An open pull request can be forgotten.** If CI stays red, `FixStopped` resets the pull request number to 0, and the next issue starts on the same branch. The source forbids this. I reproduced it, and the pipeline's own review had left it open as high.

## What the model could not express
- **Departures with sound reasons:**
  - Lanes are not split into batches.
  - `add_repo` is replaced by a clone with proven push access.
  - Releases wait for all lanes to finish.
  - Only releases, not merges, are ordered by layer.
- **Not recorded as a departure:** the gate runs inside the lane, while the source has the session run it.
- **Not real departures:** eight entries are only notes about stalled paths.
- **Missing from the library:**
  - It cannot wait on an outside condition, such as CI or a publish job, without an agent polling.
  - It cannot keep a value from a refused answer when that value names something that really exists, such as an open pull request.

## Top three changes
All three are in `formalize3/compiler/`:
1. **`artifacts.ts` (lines 212 and 285):** keep the "Round" marker from breaking the outcome's own check, and test every default answer against that check.
2. **`routes.ts` and `compile.ts`:** require one scripted path where every lane merges and every repository releases, and block the run if it can't be built.
3. **`chart.ts` (lines 427–479) and `review.ts`:** keep or look up outside things named in a refused answer, and don't end `formalized` while high review findings are open.

The stall looks like an engine fault, but I did not find its cause. The compiler's `check.sh` should rerun such a path once instead of sending it to the writer as a model fault.
