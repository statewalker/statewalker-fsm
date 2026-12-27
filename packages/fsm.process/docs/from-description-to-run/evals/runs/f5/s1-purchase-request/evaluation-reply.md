The f5 library for `s1-purchase-request` scores **24 / 24**. All 12 generated paths pass on two fresh copies, and the traces match once run ids and times are masked. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 24, "C9": "n/a" }
```

- **C9:** it does not apply, because the process has no agent states.
- **C2:** no generated path sends the request back exactly once and then approves it; `edit-edited` covers that by going round twice. I wrote the single-round case by hand, plus two variants, and all three pass.
- **C8:** 2 `Compile` runs, 1 `Check`, no dead end, 76 s of machine time.

## Three findings that matter most
1. **The threshold's value is not pinned from above.** With the default changed from 1000 to 1400, all 12 paths and both rule layers still pass. The other four faults I planted were caught by the paths.
2. **The manager's form does not show why the request came back.** After an edit it neither repeats the question nor says the request was edited. The guide asks for this, but `completeness.ts:733` has only a comment where the check should be.
3. **No generated path has an edit that changes the route.** The edited amount goes from 450 to 1000, both small, so going from `Edit` to `Finance` is never run. My hand-written path for it passes.

## What the model could not express
The review goes to anyone with the manager role, not to the requester's own manager. This is the only declared departure. The engine can address one person, but only from handler code, which this library does not have. The source asks for nothing else the library lacks.

## Top three changes
No criterion lost a point, so these would strengthen the result, not raise the score. Paths are under `formalize3/`.
1. **`writer/GUIDE.md`:** ask for threshold examples on both sides, 1000 and 1001.
2. **`compiler/completeness.ts`:** write the missing check for a form that is reached again without showing why.
3. **`model.schema.json` and `compiler/chart.ts`:** let a form name one person from a parameter or a variable, which removes the departure.

I saw the f4 evaluation's scores and its first finding before scoring this run. That finding was the same threshold gap, which I reproduced here myself.
