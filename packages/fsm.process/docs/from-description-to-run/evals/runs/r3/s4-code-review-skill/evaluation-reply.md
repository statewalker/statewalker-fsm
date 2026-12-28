The library scores 23 out of 24, and the real-agent run passes. I reran everything on fresh copies with a frozen copy of the scripts, and wrote `evaluation.md` and `evaluation.json` into the work folder. I changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Paths:** all 34 pass in both copies, with the same ends, child counts and final files.
- **C5, the lost point:** some outcomes are false on routes that exist. For example, `SpecSource` promises `specStatus` and `spec`, but after `reviewFailed` only `notice` is set.
- **C9:** `real-reviewed` ended `reviewed` in 54 s. The review it wrote is good: it found the magic numbers, the missing receipt line, the unrequested coupon and the `> 10` error. `ReadSpec` was not on that path, so no real agent has run it.
- **Strength of the path checks:** I broke the chart in eight ways, and the paths caught five. The three misses are the word limit (finding 1) and the texts on two branches no path takes (finding 2).

## Three findings that matter most
1. **The 400-word limit does not hold.** The check counts spaces, not line breaks, so a 900-word report with one word per line was accepted. Removing the check fails no path.
2. **Two branches from the owner's answers have no path.** These are "no axis gave a report" and "the user did not answer about the spec". Both worked when I probed them, but the compiler drops their paths as "not realizable".
3. **The report can hide a tracker failure.** If the tracker is down and the user then turns the question down, `review.md` says only that they did not answer.

## What the model could not express
- It declares no departures, and I found nothing the source asks for that is missing.
- The smell baseline is a start parameter with a default, so a caller can replace it. The source says the Standards axis "always carries" it.

## Top three changes
All paths are under `formalize3/`. Only the first would have raised the score.

1. **`compiler/completeness.ts`:** report any outcome that one of the step's own events makes false (C5).
2. **`compiler/children.ts` and `compiler/routes.ts`:** generate paths where every child reports a failure. Reroute a path that strays instead of dropping it.
3. **`writer/GUIDE.md` and `compiler/completeness.ts`:** explain how to count words over any whitespace, and ask for a counter-example for each condition of a check.
