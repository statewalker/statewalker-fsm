**The session scores 23/24, and the real-agent run (C9) passes.** The process is faithful to the source, but the generated path checks miss some of what the source asks for.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Reruns:** all 19 paths passed on both fresh copies, and every data file was byte-identical between them.
- **C5 (2):** some outcomes are false on some exits. For example, `AllAccepted` says `failed-sections.md` is blank even when it sends `someFailed`.
- **C8 (3):** 3 `Compile`, 1 `Check`, no dead ends; 288 s of machine time and $1.35.
- **C9:** `real-approved` ended `approved` with a sound report. Both reviewers accepted at the first review, so real agents never went through the fix loop or a redo.

## Three findings that matter most
I broke the process on throwaway copies and reran the relevant paths. The intact process does pass these values on; only the checks fail to prove it.

1. **Requested changes are not proven to reach the writer.** With `changes` and `previous` emptied in the spawn, both `final-approval-changes-asked` paths still pass. The redone section's text is identical to the original.
2. **Review notes are not proven to reach the writer.** With `reviewNotes` withheld from `Draft`, both fix-round paths still pass. The checker flags this as `NEEDED`, but the pipeline files it only as a note.
3. **Outline order is not checked.** With the sections joined in reverse, `approved` and `final-approval-changes-asked` still pass.

The `forms` checks also tell nothing: they look for the same report title on every path.

## What the model could not express
- **Declared departure:** the process cannot resume a run stopped by a technical failure.
- **Not declared:** the final approval form has one text for all named sections, so each redone section gets everyone's changes.
- Nothing else the source asks for is missing from the library.

## Top three changes
Only the second would raise the score. The others make the passing paths mean more, because C2 counts only whether paths pass.

1. **`formalize3/compiler/artifacts.ts` (`defaultRow`):** show the redo parameters and review notes in the stand-ins' text. Also make `NEEDED` a failure in `formalize3/compiler/findings.ts`.
2. **`formalize3/writer/GUIDE.md`:** require an outcome to hold on every exit of a step or phase, with a check in `formalize3/compiler/completeness.ts`.
3. **`formalize3/compiler/simulate.ts`:** check the order of files built from a list, which needs an ordered check in the skill's `scripts/trace.mjs`.

I wrote `evaluation.md` and `evaluation.json` (seven findings with fixes) into the work folder. I changed nothing else in the repository and made no commits.
