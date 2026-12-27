I reran the Formalize3 session for `s8-onboarding` on fresh copies and scored it **20 / 24**. C9 does not apply, because the process has no agent states.

```json
{ "scenario": "s8-onboarding", "iteration": "f5",
  "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 20, "C9": "n/a" }
```

- **C1:** both processes pass `validate --strict` with no warnings, and the build succeeds.
- **C2:** with the timers shortened, 43 of 43 paths pass on both copies, and all 10 expected paths are covered. On the delivered library, 28 of 43 don't end, because they wait for real dates in 2027.
- **C7:** all 43 traces are identical between the two copies.
- **C8:** 2 compiles, 1 check, no dead end; 419 s of machine time and $1.41.

## Three findings that matter most
1. **The real timers are never tested.** The test copies replace every wait with a short one. I made the welcome email wait for the wrong date and the stock retry wait 9 days instead of 1. All 38 paths I ran still passed.
2. **A withdrawal declined once can't be made again while the teams work.** I ran this case: the form never reopens, although the source allows withdrawal at any point before day one.
3. **A laptop switch is forgotten when the start date moves.** The manager picked Linux, the date moved, and IT was asked for a Mac again. `check.sh` does warn that no path checks this parameter, but the driver still reports `check: ok`.

## What the model could not express
- **Next working day:** IT retries after one day instead, and the stated reason is wrong. The engine gives event tables `state.enteredAt`, but the writer's guide doesn't list it.
- **Three different child processes:** a spawn names only one process, so IT, Facilities and Payroll share one child that switches by team. This is not declared as a departure.
- **A cancel that stays open beside running children:** this is finding 2, and it is not declared either.
- **Smaller declared departures:** public holidays count as working days, and people are addressed by role, not by name.

## Top three changes that would have raised the score
Paths are under `formalize3/`.
1. **C2, `compiler/short.ts`:** keep each timer and shorten the time it reads, instead of replacing the timer.
2. **C4, `model.schema.json` (with `compiler/children.ts`):** let one spawn start different child processes.
3. **C3, `writer/GUIDE.md`:** offer `state.enteredAt` with a next-working-day example. The skill's `scripts/cases.mjs` must then stop flagging it as impure.

I wrote `evaluation.md` and `evaluation.json` to the session's work folder, changed nothing else in the repository, and made no commits.
