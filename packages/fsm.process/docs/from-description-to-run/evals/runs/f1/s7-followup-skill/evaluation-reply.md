**s7-followup-skill, run f1: 20 out of 24, and C9 (the real-agent run) fails.** All 58 scripted paths pass on two fresh copies, with identical traces.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 3, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 20, "C9": "fail" }
```

**C9:** `real-resolved` ended `waitingOnHuman` instead of `resolved`, after 4 min 20 s. Both lanes stopped at `Fix`, and the agents were right to stop because the fake GitHub cannot support the work. 14 of the 24 agent states never ran with a real agent, including the whole gate and release.

## The three findings that matter most
1. **The fake GitHub is not usable by a real agent.** The checkouts have no `origin` and share one git repository, and comments cannot be read back. `gh pr view` returns #31 for any number.
2. **The final report loses steps.** `ReportBlocked` picks single lines containing "Waiting on human:" out of `progress.md`. In the real run, steps 1 to 3 for issue #11 are missing from the lead, though they remain further down. The scripted paths miss this because their sample texts are one line long.
3. **No path shows a critical finding fixed, re-verified and cleared.** The path described as "taken twice, then left" actually leaves the loop through a GitHub failure.

Two smaller faults cost points in C4:
- **Stale verdict:** `verdict.md` is never cleared between issues, so `Recover` for issue #12 was given the verdict on #11.
- **Missing input:** 13 prompts refer to a `workspace` parameter they are not given.

## What the model could not express
- **Order between parallel lanes:** "lower layers merge and release first" became list order, plus an agent waiting for the lower layer's release on npm. This is the one real loss.
- **Keeping other lanes running when one fails:** this is not a rule of the model, so each lane routes its own failures instead.
- **Preparing every repository before any lane starts:** preparation moved into each lane.
- **Clearing a file when a loop takes its next item:** this causes the stale verdict, and it is not listed as a departure.
- **Harmless departures:** lanes are not split into batches, and reviewers answer in a file. Both have sound reasons.

## Top three changes to the compiler
1. **`formalize3/compiler/artifacts.ts`:** give each fake repository its own git repository with a remote, make the fake `gh` remember what it creates, and use multi-line sample texts. This addresses C9 and would have exposed the C6 fault.
2. **`formalize3/compiler/routes.ts` (line 1017):** make the "taken twice, then left" path leave the loop through a success event. This addresses C2.
3. **`formalize3/model.schema.json`, with `compiler/chart.ts`:** let a file belong to one item of a loop and be cleared for the next. This addresses part of C4.

I wrote `evaluation.md` and `evaluation.json` into the work folder, with all eight findings and their evidence. I changed nothing else in the repository and made no commits.
