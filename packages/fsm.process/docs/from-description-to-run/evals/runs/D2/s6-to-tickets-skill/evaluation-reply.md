The D2 run of `s6-to-tickets-skill` scores 20 out of 24, and C9 fails. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository, and made no commits.

```json
{ "scenario": "s6-to-tickets-skill", "iteration": "D2",
  "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 2 },
  "total": 20, "C9": "fail" }
```

**C9:** the shipped real-agent path ended `published` in 1 of 6 completed runs and `referenceNotFound` in the other 5. A GitHub-tracker variant I made ended `published`.

## Three findings that matter most
1. **The real-agent path contradicts itself.** It sets the tracker to `local` but asks for issue `#42`, which exists only in the fake `gh`. The `Fetch` agent usually looks for a local file and gives up.
2. **`check.sh` stops healthy real agents.** `scripts/trace.mjs:282` does not count a job with status `started` as running, so the run was cut off after 14 seconds. Adding `started` fixed it on my copy. The D1 evaluation reported the same bug.
3. **The run's `check: ok` depends on leftover traces.** In a folder without `logs/`, `check.sh` stops at `RULE NO CASE ToTickets/PublishIssues: published` before any path runs, and a second run stops there too. The writer saw this but did not record it in `RESULT.md`. With that layer switched off, all 14 paths pass.

## What the model could not express
- **Recorded departure:** ticket files go to the run's shared data, not the project's own `.scratch/` folder.
- **Other trackers:** the prompts name only `gh`, so Linear, which the source names, has no command. A tracker value such as `local files` also goes to the real-tracker branch without warning.
- **A failing example for a check:** no path shows a draft with a blocking cycle being sent back. The rule itself works when I feed it a cycle.
- **Checks on the ticket files:** no path looks at their content.
- **Not enforced, though the model could:** tickets pass as published without a link to their parent issue.

## Top three compiler changes
Paths are under `alternatives/D-compiler/`.
1. **`compiler/compile.ts`:** build the real-agent path from the route that keeps the parameters' own examples. This addresses C9.
2. **`model.schema.json` and `compiler/artifacts.ts` (lines 76 and 337):** add a `badExample` beside each outcome's `check`, play it on the send-back path, and check the ticket files' content. This raises C2.
3. **`writer/GUIDE.md` and `compiler/model.ts`:** ask for a phase around a person-driven loop that shares data, and an `enum` on any parameter compared with a fixed value. The chart is currently flat, with 13 steps under the root. This raises C3 and C4.

A fourth change would make `check: ok` trustworthy: have `compiler/compile.ts` generate a rule case for each checked agent outcome. On a copy without logs, adding that case for `PublishIssues` gave exit 0 with 14 of 14 paths passing.
