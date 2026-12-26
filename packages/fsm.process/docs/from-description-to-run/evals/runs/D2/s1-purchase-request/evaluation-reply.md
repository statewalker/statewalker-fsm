**D2, s1-purchase-request: 24 / 24. C9 doesn't apply, because the process has no agent states.**

```json
{ "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }
```

- **Reruns:** all 8 generated paths pass on two fresh copies, with identical traces. Recompiling `model.json` gives byte-identical charts, paths and `MAPPING.md`.
- **Expected paths:** all are covered, including the unchanged second resubmission.
- **My own checks:** six extra paths also end as they should. Of eight deliberate breaks to the chart, the checks caught six.
- **Effort:** one validate attempt, one check run and no dead ends, in 82 s of wall time (70 s of machine time).

## Three findings that matter most
1. **Some generated form checks prove nothing.** The compiler checks for any variable whose value happens to appear in the message. So `ask` matches "Your manager asks" and `approve` matches "approved", though neither form shows a verdict.
2. **A form can't go back to the same person.** `Edit` is open to anyone with the requester role, so one requester could edit another's request.
3. **Nothing checks pre-filled values.** With `Edit`'s defaults removed, every check still passes, so a requester could get a blank form unnoticed.

## What the model could not express
- **A particular person:** "their manager" is recorded as a departure, but "the requester again" is not. The engine can address a form to whoever answered an earlier one; the model can't.
- **Events with their own name on the way to an end:** `givenUp` and `notPlaced` are sent as `rejected`, though each keeps its own description.
- **Missing from the library:** nothing else the source asks for.

## Top three changes
The score is already at the maximum, so these would strengthen the checks and fidelity, not the total. Paths are under `alternatives/D-compiler/` unless noted.

1. **`compiler/simulate.ts`:** check only the values a message actually inserts, and add checks on pre-filled values. The second part also needs support in the skill's `scripts/trace.mjs` and `check.sh`.
2. **`model.schema.json` and `compiler/chart.ts`:** let a form name an earlier form whose answerer must answer it. Until then, `writer/GUIDE.md` should ask for a departure on each such step.
3. **`compiler/routes.ts`:** generate paths for forms that are asked again, and for declines that share an event with an answer. Five of the 18 state and event pairs are never run, all of them re-asks; my own paths ran three of those five and they work.

I wrote `evaluation.md` and `evaluation.json` (seven findings) to the work folder, changed nothing else in the repository and made no commits.
