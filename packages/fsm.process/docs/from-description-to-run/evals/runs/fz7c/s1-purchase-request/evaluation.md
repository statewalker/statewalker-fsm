# fz7c / s1-purchase-request (Formalize, style `code`)

Scores: C1 3, C2 0, C3 2, C4 2, C5 2, C6 2, C7 3, C8 0 = 14/24. C9 n/a. See evaluation.json for findings.

Run ended `timedOut` (Check/timeout 30m, Check visit 3). Export holds logs only; the library scored is the run's last assembled `out/` (home/runs/*/instances/root/data/out in the run home).

- C1 3: `validate: ok; build: ok` (rerun with the frozen check.sh).
- C2 0: 0/14 paths end. `inspect --history` of decline-fill: two records (start, step to FillRequest); no request ever issued. Cause: no handler opens the asks and the engine opens asks only for table leaves (src/core/instance.ts:2428). With bare `ctx.form(id)` handlers added on a copy: 8/14 PASS, 6 FAIL only on form text (`${}` messages and re-ask reasons are applied only for table leaves).
- C3 2: chart faithful to the source (fill, manager approve/reject/send back, answer, amount > threshold param 1000, finance, order); MAPPING.md never written (Report never ran).
- C4 2: people are asks and the amount is a trigger, but the asks are unopenable in this style.
- C5 2: imperatives and fact outcomes; no MAPPING.md Goals.
- C6 2: triggers clean (watch keys only, one event, only the triggers import); the form-opening handlers are missing.
- C7 3: deterministic (every run stalls identically in FillRequest; Checks 1-3 gave the same 14 NOT ENDED) — vacuous.
- C8 0: timed out, 5 reworks, 3 Verify rounds, 65.6 min machine.
