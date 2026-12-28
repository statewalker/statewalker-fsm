**s12-house-building scores 20 / 24, and C9 passes.** `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scenario": "s12-house-building", "iteration": "h6",
  "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 },
  "total": 20, "C9": "pass" }
```

- **Paths (C2):** every expected path is covered. As delivered, 62 of 70 scripted paths pass on both copies. The other 8 wait on the source's real timers (1 to 60 days) and pass on copies with shortened timers.
- **Reproducibility (C7):** I compared 70 traces between the two copies and found no differences.
- **Real agent (C9):** `real-handed-over` ended `handedOver` with one call to each agent. Both agents are on normal tier and medium effort, which fits their work, and the files they wrote meet their outcomes.
- **Effort (C8):** 2 compiles, 1 check, 1075 s of machine time and $3.191.

## Three findings that matter most
No generated path reaches these; I found them with my own probes.

1. **Similar reservations fail the run after the keys are handed over.** With `Scratched door!; scratched door`, the run ends `failed` because the spawn key "is the key of an earlier item". The last invoice is never sent.
2. **An unanswered change request stops the site.** The foundations are accepted, but the walls cannot start until the client says there is no change. In the source, asking for a change is optional.
3. **A lost condition does not cancel at once.** If the client refuses the special foundations, the contract stays open until the objection period ends, up to two months. No departure says so.

## What the model could not express
- **Stated as departures:**
  - stopping work in the middle of a stage
  - closing the change request when the roof is accepted
  - addressing one particular trade or neighbour
  - calendar mornings and working days
  - ordering materials ahead of a stage
- **Not stated:**
  - cancelling at once when one of two parallel conditions is lost
  - an optional request that holds nothing up
  - different kinds of children side by side, so `SiteTrack` holds five unrelated kinds of work behind a router

## Top three changes
All files are under `formalize3/`.

1. **Leave at the first lost child:** add `spawn.missing.when: "first" | "all"` in `model.schema.json`, and stop the other children in `compiler/chart.ts:612`.
2. **Allow several spawns in one step, some optional:** change `model.schema.json` and `compiler/chart.ts`. This removes the router and its dead branches, and fixes the blocked site.
3. **Require unique spawn keys:** refuse keys made only from a slug of free text in `compiler/model.ts`, test a repeated item in `compiler/children.ts`, and state the rule in `writer/GUIDE.md`.
