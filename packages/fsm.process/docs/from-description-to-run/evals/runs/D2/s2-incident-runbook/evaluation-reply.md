The compiled process works on every route I ran, but the compiler's generated tests miss half of the expected routes. The real-agent path it shipped cannot finish.

```json
{ "scores": { "C1": 3, "C2": 1, "C3": 3, "C4": 3, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 21, "C9": "fail" }
```

- **C2 (1):** all 9 shipped paths pass, but they cover only 4 of the 8 expected routes. Nothing reaches a SEV1 or SEV2 resolution, `Postmortem`, or either 15-minute timeout. `RESULT.md` does not say the timeouts went untested. My own probe paths for the four missing routes all passed, with timers cut to 5 s.
- **C5 (2):** `MAPPING.md` has no row for the backup engineer's 15-minute silence, and there are three smaller wording faults.
- **C9 (fail):** in 2 runs of 2 the agent diagnosed SEV1, so the run stopped at the commander's form, which the path never answers. My variant that answers that form ended `resolved`, with good files, so the fault is in the path and not the process.

## Top three changes to the compiler
These are also the three findings that matter most. Files are under `alternatives/D-compiler/`.

1. **`compiler/routes.ts` and `compiler/artifacts.ts`: make decisions on the same variable agree.** Five paths were dropped. Four took the SEV1 branch and then the "SEV3, no postmortem" branch, which is impossible. The fifth lost its severity when a later decision's example overwrote it.
2. **`compiler/compile.ts:100-103`: make the real-agent path cope with the agent's own choice.** It should answer every form the agent's result can lead to, and pass through every agent state.
3. **`compiler/routes.ts:78-81`: test long deadlines.** The generator skips any timer over 5 s. It should run those routes on a copy with shortened timers, or name them as untested in `RESULT.md`.

The writer could not have caught the first problem from the check: the compiler does not print dropped paths, and the check still ends with `check: ok`.

## What the model could not express
- **A form for one particular person:** "the engineer who acknowledged" becomes the role `engineer`, with the name in the message. This is recorded as a departure.
- **A shortened timer for testing:** not recorded.
- **Path answers that depend on what the agent decided:** not recorded.

The library itself lacks nothing the source asks for.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits. There were no `FRICTION:` lines to quote, since this was not a skill session.
