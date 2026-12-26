**D3 on s7-followup-skill scores 19 / 24, and C9 (the real-agent run) fails.** The compiled process handles the source well, but the generated paths and fakes don't test it properly.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 |
|---|---|---|---|---|---|---|---|---|
| 3 | 0 | 2 | 2 | 3 | 3 | 3 | 3 | fail |

- **C2:** all 13 generated paths pass on both of my copies, but they cover only 3 of the 9 expected ends and cases. Missing are the `waitingOnHuman` end, two lanes at once, two issues in sequence, a re-verified critical fix, the three-pass limit and a brand-new package. I added my own test paths on a copy, and the library handled all six correctly.
- **C9:** the first run was stopped by a checker bug (finding 1). Run directly through the CLI, it made 19 agent calls in about 8 minutes, then ended `failed` at `Checkpoint` instead of `resolved`.

## The three findings that matter most
1. **The checker kills healthy real-agent runs.** `check.sh … claude` reported "waits on nothing" while `Claim` was working. `trace.mjs:282` in the skill's `scripts/` doesn't count the engine's `started` job status; add it.
2. **Missing coverage still prints `check: ok`.** The compiler dropped the `waitingOnHuman` path as "not realizable" and only noted it. An end with no path should be a failure.
3. **The fakes contradict themselves.** A posted comment never appears when read back, and npm already serves the version about to be released. The agents noticed, so both gates chose "Waiting on human", and `Checkpoint` wouldn't claim a comment it couldn't find.

## What the model could not express
- **Recorded as departures:** lower layers releasing before higher ones, batches of about seven issues, and preparing every repository before any lane starts.
- **Not recorded:**
  - One failed lane cancels the others and ends the run without a report.
  - The model can't say which outcomes a grandchild such as `Gate` should play in a path.

## Top three changes to the compiler, schema or guide
1. **Scenarios for paths** (`model.schema.json`, `compiler/artifacts.ts`, `compiler/simulate.ts`): let the model name the spawned items and each child's outcomes at any depth. This could raise C2 from 0 to as much as 3.
2. **Fakes that remember** (`writer/GUIDE.md`): document `sets`, `when`, `unless` and `once`. The schema already supports them, but the guide never mentions them. This targets C9.
3. **Failures and limits that carry their facts** (`compiler/chart.ts`, `writer/GUIDE.md`): give the three-pass limit a reason, and route failed hand-off steps to the report. This would raise C4.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
