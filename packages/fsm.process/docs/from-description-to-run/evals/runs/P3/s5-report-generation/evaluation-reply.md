The library scores **23 / 24**, and the real-agent run (C9) passes. All 12 scripted paths pass on both fresh copies with identical traces.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **C5 lost the point:** one event can state something false (finding 2), and the Goals part of `MAPPING.md` leaves out the two composites.
- **C9:** `real-approved` ended `approved` after 6 real agent calls, and the files meet the outcomes. Both reviewers accepted the first draft, so no real agent went through the fix loop.

## The three findings that matter most
1. **The generated paths miss the two behaviours their loops exist for.** I broke each one on a copy, and all 12 paths still passed both times:
   - With the skip rule removed, every section is rewritten after a change request, not just the named ones.
   - With the appendix removed, the reviewer's remaining notes no longer reach the report.
2. **The requester can get a wrong reason at the final approval.** If they name section 2 but leave the changes text empty, the form reopens with "Name at least one section of the report". The broader `sectionUnknown` answer catches the case before the right message can show.
3. **An unchanged draft passes as a revision.** In `section-fix-rounds`, the second and third `Draft` calls wrote no file and still sent `drafted`.

## What the model could not express
`RESULT.md` says there are no departures, but four things should have been noted:
- **Changes per section:** one text serves all the named sections. This is recorded, but only as an assumption.
- **A list of questions:** the brief has eight fixed text fields instead.
- **Whether a revision changed anything:** the check cannot compare a draft with the previous one.
- **One failing section:** it ends the whole run, and nobody was asked whether that is right.

The library lacks nothing the source asks for. However, no path reaches the `checkFailed` end, so the expert's answer about a section that never comes back was never run.

## Top three changes
Paths are under `alternatives/D-compiler/`. Only the second touches the point lost here; the other two would make the C2 and C6 scores mean more.
1. **`compiler/simulate.ts`:** check the number of children after a change request, and check that the appendix appears when the fix rounds run out.
2. **`compiler/model.ts` and `writer/GUIDE.md`:** report a later answer that catches an earlier one whose required text is blank, and tell the writer to exclude that case.
3. **`compiler/compile.ts`:** run `completeness.ts` in `--check`, so the writer sees the unchanged-draft problem and the failing-section question.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits. The compiler findings use the target `skill`, because the format has no target for the compiler.
