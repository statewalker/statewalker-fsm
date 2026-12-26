The D3 compiler library for `s8-onboarding` scores **17 / 24**. All 19 kept paths pass on both of my copies with identical traces, but four of the ten expected paths don't exist. The process behaves correctly on those four routes when I run them myself; the compiler failed to generate working paths for them.

```json
{ "scenario": "s8-onboarding", "iteration": "D3",
  "scores": { "C1": 3, "C2": 1, "C3": 1, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 },
  "total": 17, "C9": "n/a (no agent states)" }
```

**C9:** it doesn't apply, because every step is a person's form, a decision, a spawn or a code-written file. There are no tiers or efforts to judge and no "Where this state sits" section to quote.

## Three findings that matter most
1. **Escalation is never run.** When one team fails to confirm, the path generator answers the other two teams' forms with IT's answers. Both escalation paths failed because of this and were dropped.
2. **Dropped paths still end in `check: ok`.** Four states (`GatherWithdrawals`, `CheckWithdrawal`, `Escalate`, `TellTeams`) have no passing path, yet the run is reported as verified.
3. **Waits and "cancel at any point" are missing.** The engine has timers, and the skill documents a cancel-at-any-point pattern, but the compiler's model offers neither.

The other two missing paths are a returned request that is then completed, and a withdrawal during the parallel work.

## What the model could not express
- **Declared – waits:** IT's next working day, the email's sending date, day one and the end of the week are only text in forms. Nothing waits for them.
- **Declared – withdrawal during the parallel work:** the run is cancelled only once the other teams answer or reach their deadline.
- **Declared – named people:** a form can address a role, not one particular person.
- **Not declared – withdrawal after the welcome email is sent:** nobody can record one before day one. Declining the buddy's form ends the run `incomplete`, not `cancelled`, although `RESULT.md` says every form before day one can record a withdrawal.
- **Not declared – who is late:** the escalation form doesn't say which team has not confirmed.

## Top three changes to the compiler
All are under `alternatives/D-compiler/`.
1. **`compiler/artifacts.ts`:** pick each child's route from its own parameters when a team fails to confirm, as the normal join already does. Also, fill an empty pre-filled field with its example. This should restore three of the four missing paths; the withdrawal path also needs a child route that ends `offerWithdrawn`.
2. **`model.schema.json`, `compiler/chart.ts` and `writer/GUIDE.md`:** add a wait step and a process-level cancel-at-any-time.
3. **`check.sh`:** fail, and name the states, when dropping a path leaves a state with no passing path.

I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.
