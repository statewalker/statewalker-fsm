The purchase-request process compiled by Formalize3 scores 24 out of 24. I reran everything on two fresh copies: all 12 generated paths pass on both, and the traces match once times and folder names are normalised.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }, "total": 24, "C9": "n/a" }
```

- **C9 and agent tiers:** neither applies, because the process has no agent states. That also means there is no "Where this state sits" prompt section to quote.
- **C8:** 2 `Compile`, 1 `Check`, no repair rounds, 90 s of machine time and $0.641.
- **C2:** every expected path is covered. "Send back once, then approve" is covered only inside a two-round path, so I ran my own one-round versions, and they pass.
- **Extra probes:** all six of my own paths end as expected, including edits that move the amount across the threshold. I ran them with the route and case checks switched off, because of finding 3.

## Findings that matter most
The compiled chart is correct, but its generated checks miss some faults. I changed one thing at a time in the chart, and all 12 paths still passed in each of these cases:

1. **Who a form is for is not checked.** Sending finance's form to the manager goes unnoticed, because `scripts/trace.mjs:63-68` does not record the addressee.
2. **Pre-filled values are not checked.** Removing them from the requester's edit form goes unnoticed, because `compiler/simulate.ts:309-337` only checks values shown in the message.
3. **The threshold parameter's effect is not checked.** Replacing `financeThreshold` with a fixed 1000 goes unnoticed. Adding a path that sets it to 500 makes a generated case fail, and `check.sh` stops before running any path.

There are no `FRICTION:` lines to quote, since the driver writes `LOG.md`.

## What the model could not express
The only departure is "their manager": the form goes to the manager role, not to that requester's own manager. The model declares this itself. The engine can limit a form to one person when it opens, but the model schema has no field for it. I found nothing else in the source that is missing.

## Top three changes to Formalize3
None of these would raise this score, which is already the maximum. The first two strengthen the checks, and the third removes the departure.

1. **`compiler/simulate.ts`**: add each form's pre-filled values to its generated checks.
2. **`compiler/compile.ts`**: fix the parameter values in the generated decision cases, then generate one path that changes a parameter (`compiler/routes.ts`, `compiler/artifacts.ts`).
3. **`model.schema.json`**, with `compiler/chart.ts`: let a form name one person. The source doesn't say how to find the requester's manager, so the model would still need a parameter or a question to the expert.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
