**Total: 23 / 24. C9: pass.** I wrote `evaluation.md` and `evaluation.json` to the work folder, changed nothing else in the repository and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 3 | 3 | 3 | 2 | 3 | 3 | 3 |

- **Reruns:** all 28 scripted paths pass on both fresh copies, with the same ends, child counts and final files.
- **C9:** the real-agent path ended `reviewed` as expected in 44 s, and all five agent calls passed their check the first time. It asked no question and took no agent loop, so neither was tried with a real agent.
- **C8:** 3 compiles, 1 check run, 334 s of machine time, $1.358.

## Three findings that matter most
1. **The paths do not prove that the smell baseline or the spec text reaches its reviewer.** I dropped each one on a copy, and all 28 paths still passed. The compiler's stand-ins print only a child's first three eligible parameters and skip texts over 80 characters. The previous run, f3, caught both changes but missed the standards files, so the gap moved.
2. **Two phase outcomes are false on their failing exits (the C5 point).** `FixedPoint` promises a diff command and commits even when it ends in `noFixedPoint` or `nothingToReview`. `SpecSource` has the same fault. f3 had it in `FixedPoint` too.
3. **A crashed child may cost the other review.** `childFailed` goes straight to `Aggregate`, which can run before the other reviewer is done. No path covers it. This comes from reading the engine's code; I did not reproduce it.

## What the model could not express
`RESULT.md` says "Departures: None", but two should be listed:
- **Waiting for the other review:** the model cannot say that the other child must finish before a child's failure is routed.
- **Why a lead step failed:** the notice names the step but gives one fixed sentence for every cause, although the owner asked for the reason.

Nothing the source itself asks for is missing from the library.

## Top three changes
1. **`formalize3/compiler/artifacts.ts` (`defaultRow`):** make child stand-ins show every parameter they read, with a short mark for long texts. This would not change a score, but it closes the gap in finding 1.
2. **`formalize3/writer/GUIDE.md`, with `compiler/completeness.ts`:** require a phase's outcome to hold on every exit, and report it when it does not. This is the only change of the three that would raise the score.
3. **`formalize3/model.schema.json`, with `compiler/chart.ts`:** let a spawn wait for all its children before a failure is routed, and let a failed step pass on its cause.
