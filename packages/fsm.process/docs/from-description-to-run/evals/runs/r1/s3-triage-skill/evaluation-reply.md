I scored this session **22 out of 24, and C9 passes**. All 102 scripted paths pass on both fresh copies, and the two copies match after normalising ids, times and paths. I wrote `evaluation.md` and `evaluation.json` into the work folder and changed nothing else in the repository.

```json
{ "C1": 3, "C2": 3, "C3": 3, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3, "total": 22, "C9": "pass" }
```

- **C4 (2):** the compiler removed the "Apply the outcome" phase, leaving the root with 37 direct children. Tiers and efforts all fit their work.
- **C5 (2):** decision outcomes and generated event texts are weak ("The decision read a move request."). Event names are also replaced by the names of the ends they reach.
- **C8 (3):** two `Compile`, one `Check`, 599 s of machine time, $2.588 and no dead end. Checks the writer ran inside its own call are not in the log.
- **C9:** the real run ended `triaged` as expected, through 8 of the 22 agent states. The agent reproduced the bug, posted a sound brief and set the right labels. `GrillAsk` was not run by a real agent.

## The three findings that matter most
There are no `FRICTION:` lines to quote, and all three findings are about the compiler rather than the skill text.

1. **The fake repository stays on the pull request's branch.** `fixtures/setup.sh` never returns to `main`, so the PR's own code sits in the checkout used for the redundancy check. In the real run, the brief for issue #42 mentioned `applyDiscount`, which does not exist on `main`.
2. **The outcome phase is dissolved.** The model had it, but `prunePhases` removed it. The compiler also adds one `…Stopped` state per agent step, 22 of the 54 leaves. The draft and apply agents therefore see only the root as context.
3. **Generated test data is weak.**
   - Filler text reached the posted comment ("**Maintainer's note:** Note 1").
   - Four pairs of paths have identical checks, and `check.sh` did not flag them.
   - After a full triage, only ready-for-agent and "already implemented" are run; the other outcomes run only through the quick move.

## What the model could not express
It declares no departures, and I found no stage of the source that it dropped. Four limits remain:
- **Overrides:** the maintainer can override only where a form is open, not while an agent works.
- **Waiting for the reporter:** the needs-info wait spans two runs, and is recorded as out of scope.
- **Tracker changes:** these are checked only through what the agent reports back.
- **Called skills:** the dependency on `grilling` and `domain-modeling` appears only in a prompt, not in `RESULT.md`.

## Top three changes
Paths are under `formalize3/`.

| Change | File | Effect |
| --- | --- | --- |
| Keep a phase when removing it would overfill its parent, and use one Stopped state per composite | `compiler/chart.ts` (`prunePhases`); Stopped names come from `compiler/model.ts` | raises C4 |
| Make decision events and outcomes state the fact found, and keep the model's event names | `writer/GUIDE.md` and `compiler/chart.ts` | raises C5 |
| Check out `main` again after the branch commits | `compiler/artifacts.ts`, near line 1193 | no score change here, but fixes the base checkout in every scenario with a branch |
