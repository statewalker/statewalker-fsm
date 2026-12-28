The s8-onboarding run scores **19 / 24**. All 38 shipped paths pass on both fresh copies with identical results, but only once the timers are shortened.

```json
{ "scores": { "C1": 2, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 19, "C9": "n/a" }
```

C9 doesn't apply because the process has no agent states, so there was also no tier, effort or prompt to judge.

**How I reran it:** the library keeps its real 2027 dates, so I stopped the plain `check.sh` run before it finished. In a plain sample of three paths, `complete` was `NOT ENDED`. For the full reruns I used the compiler's own `short.ts` copies, which change only the timers, as `RESULT.md` describes.

## Three findings that matter most
1. **A withdrawn offer can be missed.** If People Ops declines the withdrawal form while the three teams are working, it never comes back in that stage. I reproduced this: declining and then withdrawing leaves the run `NOT ENDED`. The source allows withdrawal at any point before day one.
2. **Declining an ordinary People Ops form cancels the onboarding.** This affects `ReturnRequest`, `WriteEmail`, `SendEmail`, `TellManager` and `AssignBuddy`. The run records "the offer is withdrawn" and the teams undo their work, yet the forms don't say so.
3. **No path covers moving the start date and then completing.** The model lists this as a departure, but the route works: my own path for it ended `complete`. The gap is in the path generator.

## What the model could not express
- **Declared:**
  - waiting until the next working day (it waits one day, weekends included)
  - a deadline on a wait
  - a form addressed to one named person
  - offering a cancel again while children run (listed in `RESULT.md`, not in `MAPPING.md`)
- **Not declared:** declining an ordinary People Ops form counts as a withdrawal.
- **Modelled, but not as expected:** the three teams share one child type with a switch, where the expectations ask for three different children.

## Top three changes
All are under `formalize3/`:
1. **`compiler/model.ts` and `compiler/chart.ts`:** put a separate withdrawal form on every waiting step before day one, and keep it available after a decline (C3, C5).
2. **`compiler/artifacts.ts`, with `compiler/children.ts`:** when a child's deadline leads to a person's decision, generate one path per answer (C2).
3. **`writer/GUIDE.md`, with `model.schema.json` and `compiler/chart.ts`:** use one process per team, and turn the source's sections into phases; 11 of the root's 15 children are flat (C4).

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
