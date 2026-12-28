The Formalize3 output for s1-purchase-request scores **24 / 24**. I reran everything on two fresh copies: validate and build are clean, and all 12 paths pass on both with matching results.

```json
{ "scenario": "s1-purchase-request", "iteration": "f6",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 24, "C9": "n/a" }
```

**C9:** not applicable, because the process has no agent states. That also means there are no tiers or efforts to judge and no agent prompt to quote.

**C8:** 2 `Compile`, 1 `Check`, no fix round, 76 s of machine time and $0.515.

## Findings that matter most
1. **Pre-filled fields are never checked (medium).** I removed `defaults` from the `Edit` form, so the requester would have to retype the whole request, and all 12 paths still passed. The six other faults I tried were all caught.
2. **No path has an edit that changes the route (low).** The edited amount goes from 320 to 1000, both below the finance limit, so `Edit` to `Finance` never runs. A path I wrote by hand, from 900 to 5000, shows it works.
3. **`MAPPING.md` lists only the root's goal (low).** The outcome of the `ManagerReview` composite can't be checked from it.

`evaluation.md` has two more low findings: `ManagerReview`'s outcome doesn't cover the requester giving up, and `cli sequence` labels the forward step `Finance` → `Order` as "again".

## What the model could not express
- **The requester's own manager:** the review goes to the role `manager`, so anyone holding that role can answer. This is the only declared departure. The engine's charts have the same limit; only a handler can address one person.
- **Anything else:** I found nothing else in the source that the library lacks.

## Top three changes
No criterion lost a point, so these would strengthen the result rather than raise the score. Paths are under `formalize3/`.
1. **`compiler/artifacts.ts`:** check the pre-filled values each time a form reopens.
2. **`compiler/routes.ts`:** add a loop route where the edit changes a later decision.
3. **`model.schema.json` and `compiler/chart.ts`:** let a form address one person from a parameter or cell, which would remove the departure.

## Limits
- **Not fully blind:** I came across the f5 evaluation of this scenario (also 24) before scoring. Findings 2 and 3 and the third change were already in it, and I checked each against this folder. f5's two medium findings no longer apply here.
- **Uncommitted compiler changes:** `formalize3/` had some while I worked. The compiler lines I cite come from that working tree, and I did not recompile the model.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
