Run f1 of `s5-report-generation` scores **22 / 24**, and C9 passes. I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 22, "C9": "pass" }
```

- **Paths:** all 15 scripted paths pass on both fresh copies. Ends, instance counts and the contents of every `.md` file are identical between the two.
- **C9:** `real-approved` ended `approved`, with a sound report. Both reviewers accepted the first draft, so no real agent ran a fix round, an outline revision or a section redo.
- **C4 (one point lost):** covers findings 1 to 3 below. The hierarchy, the context agents receive and the tiers are right; all four agent states are `normal` / `medium`.
- **C5 (one point lost):** the outcomes of `CountQuestions` and `MatchSections` hold whatever happens.

## The three findings that matter most

1. **The generated paths cannot see wrong section content.** Every section gets the same stand-in text. I broke `JoinSections` so that section 1's text appears under every heading, and all 15 paths still passed.
2. **A form reopened by a decision does not say why.** A requester who names no known section, or gives too many questions, sees the same form again with no explanation. The reason is in the run's log, but the form never shows it.
3. **No path checks what a redo or a fix round receives.** All 15 paths still pass when the change request and previous text are dropped from a redo. They also pass when `Draft` no longer reads the review notes, with only a validator warning.

## What the model could not express

`RESULT.md` declares no departures, and I found nothing the source asks for that is missing. There are two small limits:

- **Section changes:** they are typed as `s1: what to change`, one per line. There is no section picker, and a change written over several lines is refused.
- **Failed sections:** one failed section stops the whole run. The source is silent on this, and it is recorded as an assumption.

## Top three changes to the compiler

All paths are under `packages/fsm.process/docs/from-description-to-run/formalize3/`.

1. **`compiler/artifacts.ts`:** `marked()` labels only text that starts with `# `, and this model's sections may not have a heading. Label untitled text by item and round too, and make the file checks expect each section's own line under its own heading.
2. **`compiler/chart.ts`:** when an event with a reason reopens a form, put `state.reason` in that form's message. `compiler/completeness.ts` should stop treating a reason alone as shown. `writer/GUIDE.md` wrongly says the form shows it.
3. **`compiler/artifacts.ts` and `compiler/children.ts`:** make the redo and fix-round stand-ins match on `changes`, `previousText` and `reviewNotes`, so a missing input fails the path.

The compiler has uncommitted edits newer than this run, so I recompiled the model with it in scratch. It now makes 19 paths, but all three broken versions still pass and no form message reads `state.reason`, so these three findings still stand.
