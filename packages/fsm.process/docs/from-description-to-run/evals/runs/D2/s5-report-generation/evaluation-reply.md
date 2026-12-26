The D2 library scores **23 / 24** and C9 passes. Its generated paths, however, pass even when I deliberately break the library.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Scripted reruns:** all 11 paths pass on both fresh copies, with identical traces and file contents.
- **C4 (the lost point):** if the requester names an unknown section, the approval form reopens with no explanation. The step that rewrites missing sections is also not grouped as a phase.
- **C9:** the session's `real-approved` path ended `approved`. So did a path I added that sends the outline back once and then changes one named section. Every real review accepted at once, so no real agent has gone through the fix rounds.

## Three findings that matter most
"Skill" here means the compiler.

1. **The generated paths miss real breakage (high).** All 11 paths still passed after each of these changes:
   - the reviewer's remaining notes were lost;
   - a redo rewrote the sections that were *not* named;
   - the change request never reached the writer.
2. **The branch from the owner's answer has no path (high).** This is the retry when a section is never accepted. My own test paths show it works, but nothing in the session proves it.
3. **A decision that sends work back to a person can't say why (medium).** The model has no `reason` on decision branches, which causes the unexplained form above.

## What the model could not express
No source requirement is missing from the library, but `departures` is empty when the first of these should have been recorded:
- **Lists in forms:** the eight questions became eight separate fields, and named sections became comma-separated ids. Typing a section's heading instead of its id counts as unknown.
- **Reasons on decisions:** as in finding 3.
- **Unaccepted sections in generated paths:** the compiler excludes that route, which causes finding 2.

## Top three changes
Only the second targets the lost point; the other two fix the evidence, which the rubric's C2 count doesn't measure.

1. **`compiler/simulate.ts`:** simulate the files that sections share with the report, and check their content rather than only headings.
2. **`model.schema.json`, `compiler/chart.ts` and `writer/GUIDE.md`:** add `reason` to decision branches and show it on the reopened form.
3. **`compiler/routes.ts` and `compiler/artifacts.ts`:** generate paths for sections that are not accepted and for unknown section names. The unknown-name path is wrongly dropped as "not realizable", yet `RESULT.md` still lists it (fix in `compiler/compile.ts`).

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
