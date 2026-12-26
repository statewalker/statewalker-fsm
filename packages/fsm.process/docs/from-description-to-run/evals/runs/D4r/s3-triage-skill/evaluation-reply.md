D4r / s3-triage-skill scores **20 / 24**, and the real-agent run (C9) passes. I reran all 44 scripted paths on two fresh copies: every one passed, and the traces were identical. `evaluation.md` and `evaluation.json` are in the work folder; I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 20, "C9": "pass" }
```

**C9:** `real-settle-settled` ended `readyForAgent` as expected, in 1m26s. The agents reproduced the bug and wrote a good brief starting with the disclaimer. However, the last agent reported the labels as "UNCONFIRMED", and the run still ended as a success.

## Three findings that matter most
1. **The main triage route is under-tested.**
   - Ready-for-human, needs-info and wontfix are reached only through the quick override.
   - No path picks an item from the attention list, resolves conflicting roles, labels an unlabeled item or confirms an unusual move.
   - 57 of 131 state/event pairs are unproved, and 33 generated paths were dropped as unrealizable.
2. **Effects are not checked.** `SetRoles` accepts any non-blank text as proof that the labels were applied. The fake tracker also never shows an edit.
3. **The chart is flat.** It has 32 leaves and no composites, so all 18 agents get the same single root line under "Where this state sits". The writer removed its own phases because they shared too little data.

## What the model could not express
- **Declared departures:** the maintainer's override "at any time", and needs-info returning to needs-triage when the reporter replies. The second looks expressible, as a form for the reporter or a path that resumes an item with earlier notes.
- **Not declared:** the phases, proof that labels were applied, and any run on a PR. PRs are covered in the prompts, but no path uses one.

## Top three changes to the compiler
All paths are under `alternatives/D-compiler/`.
1. **`compiler/routes.ts` and `compiler/simulate.ts`:** when a route proves unrealizable, search again without the step that broke it. Report any person's answer left without a path as a finding. This would raise C2.
2. **`writer/GUIDE.md`:** require a check on every outcome that records an effect, and a fake that remembers edits. Also require the root outcome to hold on every end; here a cancelled run can leave `needs-triage` applied. This would raise C5.
3. **`compiler/chart.ts` (`prunePhases`) and the phase rule in `writer/GUIDE.md`:** keep a phase that is a named stage of the source, even when many cells cross it. This would raise C4.

There is also a small compiler bug in `compiler/model.ts` (`normalizeEvents`). It renames events but not their mentions in the prompts, so `Interpret` is told to claim `mappingMissing` when only `setupNeeded` is valid.
