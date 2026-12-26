I scored run D4 of `s7-followup-skill` at **17 / 24, with C9 failing**. The chart handles the source's hard cases, but the delivered paths prove almost none of them. `evaluation.md` and `evaluation.json` are in the work folder; nothing else in the repository changed and I made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 0 | 2 | 2 | 2 | 3 | 3 | 2 | 17 | fail |

- **C2:** all 13 generated paths pass, but they cover only 4 of the 10 expected ends and tests. The `waiting-on-human` path ends that way while its report says "Nothing.", so I did not count it; counting it would make C2 a 1. My own stand-in paths for the missing cases pass on the unchanged chart.
- **C9:** `check.sh` stopped my first two real-agent runs while the agent was still working. With one line of the script corrected on a scratch copy, the third run ended `failed` instead of `resolved`.

## The three findings that matter most
1. **Routes inside the `Lane` child process get no paths.** The path generator decides a child's branches from its start parameters only, so it refuses every route that depends on something the child writes later. That leaves 81 of 99 `Lane` pairs unproved, and none of the five expected tests has a path.
2. **A failed side step loses the report.** In the real run, `CommitNote` could not push the handoff note. The run ended before writing `report.md`, although the steps for the human were ready. One failed lane does the same.
3. **`check.sh` stops healthy real-agent runs.** `trace.mjs` does not count the engine's `started` status as live, so an agent quiet for 6 seconds is stopped. The fix is to add `"started"` to that list in the skill's `scripts/trace.mjs`.

## What the model could not express
The writer declared all four as departures:
- **Lane order:** the lower layer cannot go first when two lanes hand back together.
- **Waiting:** a wait on CI or a publish job happens inside an agent's step, not in a state of its own.
- **Batches:** a batch is only a number on each issue, not a separate agent.
- **The gate:** its steps are written twice, for issue and version pull requests. A child process could have expressed this one.

I found nothing else in the source that the library lacks.

## Top three changes
All files are under `alternatives/D-compiler/`; the score effects are my estimates.
1. **`compiler/simulate.ts` and `compiler/artifacts.ts`:** leave a child's decision open when it reads something the child writes, then replay those writes along the route. This should raise C2 to 2 or 3, if the writer also gives examples with two lanes and two issues. Trying only the first half gave 24 paths instead of 13, but the 11 new ones expect the wrong end and three existing ones broke, so both halves are needed.
2. **`writer/GUIDE.md`, with `prunePhases` in `compiler/chart.ts`:** set tier and effort by each step's work, since 16 of 24 agent states run on `big`/`high`, some of them mechanical. Also keep the phases the writer models and make a repeated stage a child process. This should raise C4 to 3.
3. **`compiler/artifacts.ts` and `writer/GUIDE.md`:** give the fake repository a remote that can be pushed to, and give late effect steps a "could not" outcome that still reaches the report. With the `trace.mjs` fix, this should let C9 pass.
