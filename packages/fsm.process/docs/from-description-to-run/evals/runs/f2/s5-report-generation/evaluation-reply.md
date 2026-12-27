```json
{ "scenario": "s5-report-generation", "iteration": "f2",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "pass" }
```

- **Scripted runs:** all 19 paths pass on two fresh copies, with matching ends, instance counts and final files.
- **C9:** the real-agent path `real-approved` ended `approved`, with all four agent states run by `claude`. The reviewers accepted both sections the first time, so it exercised no fix round and no requested change.
- **C8:** 2 compiles, 1 check run, 217 s of machine time without the expert's wait, $0.90. The writer's own check runs inside its session are not logged, so they are not counted.

## The three findings that matter most
I reproduced all three on copies; together they cost the point on C4.

1. **A misnamed section gets no explanation.** The requester sees the same approval form again, although `MAPPING.md:82` says they are told which name was not found. The compiler drops the reason because one of the two cells it names is already in the form's message.
2. **One failed writer stops the others.** Sections still being written are cut off, and the retry form lists them as ones that could not be written. The expert's answer was to rerun only the failed section.
3. **An old introduction passes after a change.** `Frame` can return "done" without rewriting anything, because last round's files satisfy its check. The compiler detects this but files it as a note the writer never sees.

The generated paths missed the first fault because their form checks look only for the subject and the title. No path takes the retry after a failed section.

## What the model could not express
It declares no departures, and the library lacks nothing the source asks for. Two limits show in how it behaves:
- A spawn cannot say "wait for the other children when one fails".
- An outcome cannot say "this file was written on this visit".

## Top three compiler changes
All three are under `formalize3/`:

1. **`compiler/chart.ts` (`toldWhy`):** drop a reason only when the message already shows every cell it names.
2. **`compiler/chart.ts`:** when the spawn has a `missing` event, end a failed child on its own end, so the join waits for the rest.
3. **`compiler/findings.ts:46` and `model.schema.json`:** send stale evidence to the writer as a finding, and let an outcome require a freshly written file.

Only the first would remove a fault without touching how children fail or the schema. C4 probably needs all three to reach 3.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository, and made no commits.
