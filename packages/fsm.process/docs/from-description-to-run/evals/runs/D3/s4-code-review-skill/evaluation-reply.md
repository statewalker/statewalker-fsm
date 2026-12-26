The D3 session scores **22 / 24, and C9 passes**. I reran everything on fresh copies and wrote `evaluation.md` and `evaluation.json` to the work folder.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "pass" }
```

- **Scripted paths:** 14 of 14 pass on both copies, with the same ends, steps, child counts and files.
- **Real agents (C9):** `real-reviewed` ended `reviewed`, and all five agent states passed on their first call. Two extra real runs, a bad ref and an empty diff, also stopped at the right ends.

## Three findings that matter most
1. **The checks on `review.md` prove almost nothing.** The eight `reviewed` paths pin only its two headings, which code always writes. On copies, I swapped the two reports, removed the `no spec available` texts, and emptied the smell baseline. Each time, all 14 paths still passed.
2. **The `PinDiff` prompt names events that don't exist.** It says "claim unresolved" and "claim emptyDiff", but the chart accepts only `noFixedPoint` and `nothingToReview`. The compiler renamed the events but not the brief. Real agents coped in both extra runs.
3. **The Standards reviewer is shown the spec.** The engine prints the spawning state's inputs in the child's prompt, including `specText`. The source separates the two reviews so they don't pollute each other's context.

## What the model could not express
The session lists no departures, and I found nothing the source asks for that the library lacks. Three limits do show:
- The model cannot keep a parent's value from just one of its children, which is why the spec leaks.
- It has no way to say that a path must check a given text inside `review.md`.
- If a reviewer agent fails outright, the whole run ends `childFailed` and the other axis's report is lost. The source doesn't say what should happen there.

## Top three compiler changes
All files are under `alternatives/D-compiler/`.
1. **Pin the content of written files:** change `compiler/artifacts.ts`, and make `check.sh` treat `NEEDED` lines as findings.
2. **Rename events in the brief too, or reject the model:** change `compiler/model.ts` near line 261, and add the naming rule to `writer/GUIDE.md`. This would raise C5.
3. **Ask for a phase around a find-or-ask loop:** change `writer/GUIDE.md`, and add a check in `compiler/chart.ts`. `CodeReview` is a flat chain of eight states today. Together with an engine fix for the spec leak, this would raise C4.

The compiler also has a bug in `artifacts.ts` (lines 298–312): the path where one axis's report is missing can never pass, so it was dropped. The chart handles that case correctly when I play it by hand.
