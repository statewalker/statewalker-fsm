The onboarding session scores **19 / 24**. The library runs the source's process and all 35 generated paths pass, with identical traces on two fresh copies. I changed nothing in the repository except adding the two evaluation files, and made no commits.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 }, "total": 19, "C9": "n/a" }
```

- **C9:** it does not apply, because every step is a form, a wait or code. There are no agent tiers to judge and no agent prompt to quote.
- **Shortened waits:** the 35 passes are on copies with the waits shortened by the compiler's own `short.ts`. As shipped, plain `check.sh` gives 15 passes and 20 `NOT ENDED`, because those paths wait for real dates. `RESULT.md` says so.

## The three findings that matter most
1. **A deadline's `set` never runs.** When a form's deadline passes, the engine takes the event straight from the timer and skips the rule that sets the variables. The next form then crashed with `No such key: surveyState`. I reproduced this with the model as it was at the first Fix.
2. **The writer was not told why its path failed.** It saw only `expected completed, got failed`. It spent both Fix rounds on that and ended by deleting the survey timer, and the run then reported no open finding.
3. **The five-working-day deadline is untested.** The compiler dropped all five deadline paths with only a note. With every deadline removed from `TeamPart`, all 35 paths still pass. The deadline does work in a path I wrote myself.

## What the model could not express
- **Stated as departures:**
  - Waiting for stock lasts one day, not until the next working day.
  - A team's partial work is lost when the start date moves.
  - The process writes the escalation itself instead of People Ops.
- **Not stated:**
  - The owner said a team's refusal should be escalated without waiting for the deadline. The process waits for the other teams to finish, yet the model records that answer as applied.
  - The expectations ask for three different child processes. A spawn takes only one, so all three teams share `TeamPart`.

## Top three changes to raise the score
All files are under `formalize3/`.

1. **`compiler/chart.ts`:** make a deadline's `set` run. This bug caused both Fix rounds (C8).
2. **`compiler/children.ts` and `compiler/findings.ts`:** generate the children's deadline paths, or report a finding when one is missing (C2).
3. **`model.schema.json` and `compiler/chart.ts`:** let a join stop at the first refusal, and let one spawn start different processes (C3, C4).

`evaluation.md` and `evaluation.json` are in the session's work folder, with the evidence for each score and four smaller findings.
