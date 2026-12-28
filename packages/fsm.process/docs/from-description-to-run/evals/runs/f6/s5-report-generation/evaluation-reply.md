The run scores **23 / 24**, and C9 (the real-agent run) passes.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Scripted reruns:** all 17 paths passed on both fresh copies, with byte-identical traces.
- **C9:** `real-approved` ended `approved` with `claude`. I also ran my own real-agent path with an outline rejection and a change to one section. It passed, and only the named section was written again. No real reviewer asked for fixes in either run, so the review-and-fix loop is proven only with stand-ins.
- **C5 (the lost point):** the generated state `EndCouldNotWork` has an outcome that doesn't state its own result. The root outcome also leaves out the end `unwritten`.

## Three findings that matter most
1. **The paths can't tell whether a changed section reaches the report.** I altered `Publish` in a copy so it never replaces a section's earlier text, and all 17 paths still passed. The stand-in writes the same text both times.
2. **The compiler silently drops a route.** The model sends `childFailed` to `unwritten`, but the chart ends at `childFailed`, while `RESULT.md` still says `unwritten`. I confirmed it by making `Publish` fail in a copy. A writer or reviewer that cannot work does reach `unwritten`.
3. **Changes to several sections are mixed together.** One text of changes goes to every named section, so each writer and reviewer is asked for changes meant for the others.

## What the model could not express
`RESULT.md` lists no departures, and I found nothing the source asks for that the library lacks. The one difference between model and library is the dropped `childFailed` route. Separate changes per section could be modelled, but weren't.

## Top three changes
Paths are under `formalize3/`. Only the outcome fixes in 2 and 3 affect the lost C5 point; the rest closes gaps the rubric doesn't score.
1. **`compiler/artifacts.ts`:** make the stand-in text for a rewritten section or a revised outline differ from the first, and check for it in the report.
2. **`compiler/model.ts`:** never drop a writer's route without a finding, and give generated end states a real outcome. An uncommitted edit already in that file rewords the outcome; I haven't tested it.
3. **`writer/GUIDE.md`:** ask that the root outcome cover every end, and that answers about several items be split per item.

I wrote `evaluation.md` and `evaluation.json` into the work folder. I changed nothing else in the repository and made no commits.
