The n2 run of `s5-report-generation` scores **23 out of 24**, and the real-agent run (C9) **passes**. All 24 scripted paths pass on two fresh copies, with the same ends, child counts and file contents.

```json
{ "scenario": "s5-report-generation", "iteration": "n2",
  "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 23, "C9": "pass" }
```

- **C5, the lost point:** when the work stops, `stopped.md` promises to say what is done but leaves out sections already accepted. `MAPPING.md` also "proves" that criterion with the broken text "Tell sends no told".
- **C9:** the real run ended `approved`. One section went through the review loop without prompting: fixes were asked for, it was redrafted, then accepted. Revision from the requester's own comments was not tried with real agents.
- **Path checks:** they are not vacuous. I put five faults into copies, such as rewriting every section or allowing only one fix round, and each was caught. Four event routes are never taken by any path: an agent in a section failing every check (`Draft` or `Review`), and the two for a failed child.

## Three findings that matter most
1. **Finished work goes unreported:** when one section fails, the requester is not told that the others were accepted.
2. **Requester input is dropped silently:** at final approval, choosing `changeFrame` with section changes also filled in discards those changes without asking again. A generated path does exactly this and passes.
3. **`RESULT.md` is out of date:** it lists the `childFailed` route as an open problem, although the chart now handles it.

## What the model could not express
It declares no departures, and I found nothing the source asks for that the library lacks. Two things are only approximated:
- **Section changes** are one text field with one line per section, so a comment cannot span lines.
- **A failed child** cannot be produced by a generated path, so that route is untested.

## Top three changes (all under `formalize3/`)
1. **`writer/GUIDE.md`:** a step that reports a stop must list the items already done (C5).
2. **`compiler/acceptance.ts`:** resolve renamed events, fail on a proof it cannot resolve, and stop copying outcomes into goals (C5).
3. **`compiler/completeness.ts`:** flag an answer that ignores a field the person filled in. This cost no point here, but it loses their input.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
