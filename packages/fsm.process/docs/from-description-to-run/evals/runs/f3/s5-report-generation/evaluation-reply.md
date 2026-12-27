The work folder scores 23 out of 24, and the real-agent criterion (C9) passes. `evaluation.md` and `evaluation.json` are in the work folder.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 23, "C9": "pass" }
```

- **Reruns:** all 22 scripted paths pass on two fresh copies, with matching traces, instance counts and files.
- **C9:** `real-approved` ended `approved` with real agents in 41 s. I also ran a path of my own that sends the outline back once, then asks for a change to one section. It ended `approved` too, and only that section was rewritten. No real reviewer asked for fixes, so the fix loop has only been tried with stand-ins.
- **C5 lost a point:** the compiler adds a state, `EndUnfinished`, whose text says the section could not be finished "after its retries". The only routes into it involve no retry.

## Findings that matter most
1. **A revision that changes nothing passes.** `Draft` and `Frame` check only that their files exist and are not empty, so the previous round's files satisfy them. With stand-ins that write nothing on later rounds, the paths still pass, and a section "revised" twice is published as "Round 1". The compiler detects this, but files it as a note that `RESULT.md` leaves out.
2. **No path proves that a redo gets its data.** I blanked the requester's changes and the section's current text on their way to the writer, and `approve-report-changes-asked` still passed. `check.sh` itself reports that no path checks the reviewer's notes.
3. **The `EndUnfinished` text is false where it is used.** `check.sh` prints two lint lines about it, but they are not turned into findings for the writer.

## What the model could not express
- It declares no departures, and the library lacks nothing the source asks for.
- One limit is not declared: the model cannot say that an agent called again must have changed its file.
- The final approval takes one text of changes for all named sections; the source does not ask for more.

## Top three changes to the compiler
Only the first would have raised this score. The other two fix defects the rubric's wording does not catch.

1. **`formalize3/compiler/model.ts`** (lines 705–721): give the `End…` states it adds a true, single-fact description of what the decision read.
2. **`formalize3/compiler/chart.ts`**: when an agent step is visited again, require that the files it claims have changed. Then remove `stale-evidence` from `NOT_FIXABLE` in `findings.ts`.
3. **`formalize3/compiler/artifacts.ts` and `children.ts`**: make the stand-ins and path checks depend on the changes, the current text and the notes. Key them to the one section concerned: today the "one Section" review paths send both sections through the fix rounds.
