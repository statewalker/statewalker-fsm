I scored this run **20 / 24**. C9 does not apply, because the process has no agent states. `evaluation.md` and `evaluation.json` are in the work folder, and I changed nothing in the repository.

```json
{ "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3, "total": 20, "C9": "n/a" }
```

**Reruns**
- **Plain check:** 47 of 56 paths pass on both copies. The other 9 are paths that a deadline ends, and they print `NOT ENDED`.
- **Shortened timers:** those 9 pass on both copies once their timers are shortened with the compiler's own `short.ts`. `RESULT.md` says this openly.
- **Reproducibility:** ends, child counts and files were identical between the copies.

## Three findings that matter most
None of these is a fault in the skill's text; all three are in Formalize3.

1. **The generated paths expire.** They hold fixed dates, but the counter-notice deadline is checked against the real clock.
   - 27 of the 56 paths should stop passing from 2027-02-05.
   - I tested two of them with earlier dates: one no longer ended, and the other took a different route from the one it pins.
2. **Dates are compared but never waited for.** The `done` path finishes the works "Started on 2027-04-05" in a run on 2026-12-29. A notice date in the past is also accepted.
3. **Conditions inside a rule go untested.** No path has an emergency, a repair share or paid additional works. My own probes for the emergency and the paid works passed, so those two gaps are in the tests, not the process.

For the skill itself, the one finding is that `scripts/check.sh` cannot run a path that a deadline ends.

## What the model could not express
- **Declared departure:** a run addresses roles, not named people, so two neighbours share the role `neighbour`.
- **Not declared:**
  - Example dates cannot be relative to the day of the run.
  - Nothing waits for the agreed start or the access date. The schema has a `wait` step, but the writer did not use it.
  - The owner is never asked to answer a counter notice served during the dispute, though the source requires an answer.

## Top three changes
Compiler and guide files are under `formalize3/`.

| Change | File | Would raise |
| --- | --- | --- |
| Write path dates relative to the run day | `compiler/artifacts.ts`, plus the skill's `check.sh` and `batch.mjs` | no score today; keeps C2 from dropping after 2027-02-05 |
| Wait until a date before the next step, and check typed dates against the clock | `writer/GUIDE.md`, `compiler/completeness.ts` | C4 |
| Add paths for conditions inside a rule, and for combinations such as silence followed by an award | `compiler/routes.ts` | C2 |
