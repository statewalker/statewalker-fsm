The library scores **23 out of 24**, and the real-agent run (C9) **passes**. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Paths (C2):** 37 of the 39 scripted paths pass on both copies. The other two wait out a one-day deadline, so they print `NOT ENDED`; both pass in a copy with shortened timers.
- **Reproducibility (C7):** the two copies have the same instance counts and the same final files for all 39 paths.
- **Real agent (C9):** `real-reviewed` ended `reviewed`, with one call for each of its six agent states. Both reports cite their sources and find real faults in the test repository. The path never reaches `LookInRepo` or `ReadAnswer`, and it takes no loop.

## The three findings that matter most
1. **Some criteria are marked as proven when they are not (C5).** `MAPPING.md` says a check proves that the fetched issue is one the commits refer to. That check only compares two things the agent wrote itself, so an unrelated issue would pass. `LookInRepo` has the same problem.
2. **One user-facing line is never tested.** No path has uncommitted changes, so "Uncommitted changes were not reviewed." is never written, and nothing reports the gap.
3. **`Pin`'s outcome is false on three of its exits (C5).** It promises a pinned diff even when the run ends with no fixed point, a rejected one or a stopped agent.

## What the model could not express
- **Departure:** the only one listed is that declining and not answering the fixed-point question share one end. That was a choice, not a limit, because `pointReply` tells the two apart.
- **Missing from the library:** I found nothing the source asks for that it lacks.
- **Limit of the model:** a cell cannot have a second example value that a path must play, which is why the uncommitted-changes line goes untested.

## Top three compiler changes
Paths are under `formalize3/`. The first two address the point lost on C5; the third closes a test gap that cost no point.

1. **`compiler/acceptance.ts` (line 61):** show what a check really tests, and don't call a criterion proven just because the outcome has some check.
2. **`writer/GUIDE.md`, enforced in `compiler/completeness.ts`:** require a phase's outcome to hold on every exit.
3. **`compiler/routes.ts`, with several examples per cell in `model.schema.json`:** play both sides of each condition in a write step, or report the side no path takes.
