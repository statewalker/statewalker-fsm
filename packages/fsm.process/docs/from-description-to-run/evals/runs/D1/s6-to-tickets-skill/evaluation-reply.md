**D1 / s6-to-tickets-skill scores 18 out of 24, and C9 fails.**

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 2, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 1 }, "total": 18, "C9": "fail" }
```

- **Overall:** the chart is sound, but the library was delivered unverified. The standard `check.sh` stops at the rule layer, so no generated path ran during the session. With the layers off, all 10 paths pass, identically on two fresh copies.
- **C2:** two expected cases have no path: declining at the quiz, and a draft with a blocking cycle. I added paths for both on a copy, and the chart handles them correctly.
- **C8:** 5 validate attempts would earn a 2. I gave 1 because the writer used all four check runs and stopped unverified.
- **C9:** the generated real-agent path ended `failed`, not `published`. It passes no conversation or reference, so the agent had nothing to break into tickets. The same path with a one-sentence conversation ends `published`.

## Findings that matter most for the skill
1. **`check.sh` kills working agents.** `scripts/trace.mjs:282` doesn't count the engine's `started` status as a running job. A real agent that logs nothing for 6 seconds is stopped as "waits on nothing"; this happened in both of my GitHub-issue runs. With `started` added, the run reached its end.
2. **The rule layer reports a false gap.** `scripts/cases.mjs:236` tries a finished child with an empty end, which can't happen for `TicketFile`. That finding helps block every path.
3. **Nothing makes the paths check what the children write.** The checker lists 8 uncovered crossings, 7 of them ticket-file parameters, but only as a note. A wrong ticket file would still pass.

## What the model could not express
- **Declared:**
  - Local ticket files go to the run's shared data, not the repository's `.scratch/`.
  - The files are written all at once, not blockers first.
  - The compiler makes no rule case from parameters. This is a compiler gap, not a limit of the model.
- **Not declared:**
  - A run with neither a conversation nor a reference still goes on to drafting.
  - Approving the quiz discards any "edges wrong" answer or typed changes.
  - If publishing fails outright, issues already created are not reported.

## Top three compiler changes
All are in `alternatives/D-compiler/compiler/`.
1. **`compile.ts` and `chart.ts:147`:** make rule cases from examples that name parameters, and drop the child-end test when the join accepts every end. I made the equivalent edits to a copy of the library, and the full `check.sh` then passed all 10 paths.
2. **`artifacts.ts`:** fill the parameters agents read from the model's own examples. This removes the cause of the C9 failure.
3. **`routes.ts`:** generate a path for every form's decline, and a rejected-then-corrected path for every checked agent step.

A real run against a GitHub issue ended `publishStopped`, because the fake `gh` returned the same issue number for two tickets. The logs contain no `FRICTION:` lines to quote.

The full evidence is in `evaluation.md` and `evaluation.json` in the work folder. I changed nothing else in the repository and made no commits.
