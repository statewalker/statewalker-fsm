**Evaluation of s2-incident-runbook, n2 (Formalize3): 22 / 24, C9 pass.** I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 2 | 3 | 2 | 3 | 3 | 3 | **22** | pass |

- **Reruns:** 31 of the 34 generated paths pass as they are. The three deadline paths wait on the real 15 minutes and pass only in copies with shortened timers. All 34 traces are identical between the two fresh copies.
- **Real agent:** `real-commander-confirmed-sets-2` ended `resolved` in 28 s, with one call each for Diagnose and Postmortem. Both files meet their outcomes.
- **Tiers:** both agent states are `normal` / `medium`, which fits their work.
- **Effort:** 3 `Compile`, 3 `Check`, 519 s of machine time, $3.12.

## Three findings that matter most
1. **An escalated run waits for the manager (C3).** `TakeOver` is a form with no deadline, but the source says the runbook stops at the escalation. The writer added it to fix a finding from the first review. The second review reported the new wait as medium, so it never went back to the writer.
2. **Generated paths miss changed and refused values.** I put two faults into copies: a raised severity no longer saved, and a lowered severity accepted. Every path that mitigates at `DecideLast` still passed. The library itself is right: my own two paths for these cases pass. `MAPPING.md` still lists "The severity was not lowered" as proven.
3. **Two events join two facts (C5).** `check.sh` flags `Fix.restored` and `TakeOver.escalated` on every run, but `RESULT.md` says no finding is open.

## What the model could not express
- **The engineer who acknowledged (declared):** forms address roles, so either engineer can answer the later forms.
- **An unset severity (declared):** after a failed first diagnosis it becomes `""`, which is outside its own allowed values.
- **Telling someone without waiting for a reply (not declared):** this led to the `TakeOver` form.

Nothing the source asks for is missing from the library.

## Top three changes
All paths are under `formalize3/`.
1. **`writer/GUIDE.md`:** a person who is only told of an end must not hold it up. Better still, add a notice that awaits no answer to `model.schema.json` and `compiler/chart.ts`. This would recover the C3 point.
2. **`compiler/completeness.ts` (`TWO_FACTS`):** also catch facts joined by "and", as the skill's `mapping.mjs` does. This addresses the main C5 fault.
3. **`compiler/routes.ts`:** when a form field replaces a stored value or is limited by it, generate one path with a different value and one with a refused value. This would not have changed the score, but it closes the gap in finding 2.
