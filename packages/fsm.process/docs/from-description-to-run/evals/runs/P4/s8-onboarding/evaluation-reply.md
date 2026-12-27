The evaluation is finished and both files are written; here is the result.

```json
{ "scenario": "s8-onboarding", "iteration": "P4",
  "scores": { "C1": 3, "C2": 2, "C3": 2, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 2 },
  "total": 18, "C9": "n/a (no agent states)" }
```

All 52 paths pass on two fresh copies, with identical traces once run ids and times are masked. `check.sh` still exits 1 on both, because two paths are `AMBIGUOUS`. I also ran seven probe paths of my own. With no agent states, there are no tiers to judge and no prompt section to quote.

## Three findings that matter most
1. **A withdrawn offer does not cancel during the parallel work.** In my probe IT declines while Facilities and Payroll stay silent, and the run never ends. The skill already describes the fix, a small withdraw form beside each waiting state (`reference/shapes.md:8`), but the model has no field for it.
2. **Many generated paths test nothing new.** Only 31 of the 52 answer sets are distinct, and 16 files replay the happy path. The `*-else` paths claim a missing field but still send it, because `artifacts.ts:155` skips absent fields instead of removing them.
3. **No path fires a timer, truly moves the start date, or lacks the contract.** The "new date" path moves 2030-03-04 to the same day. My probes of the past deadline, the email-day timer, a real date move and the missing contract all passed, so there the gap is in the path generator, not the process.

## What the model could not express
- **Declared by the writer:**
  - a cancel from any open step
  - extra test paths of the writer's own
  - a form addressed to one particular person
  - a retry counted in working days (it waits 24 hours)
- **Not declared:** two deadlines on one step. The out-of-stock wait ignores the confirmation deadline, so by the chart it can delay the escalation by up to a day.
- **Missing from the library:** the notices to the manager and the teams are files nobody is shown. The escalation also doesn't say which team is late.

## Top three changes
All are under `alternatives/D-compiler/`.
1. **Cancel at any point:** add it to `model.schema.json`, `compiler/chart.ts` and `writer/GUIDE.md`.
2. **Better generated paths:** in `compiler/artifacts.ts` and `compiler/routes.ts`, remove absent fields, drop duplicates, put deadlines in the past and use a different new date.
3. **Notices and escalations that reach people:** in `compiler/completeness.ts` and `writer/GUIDE.md`, report files nobody sees and escalations that don't name the late team.

## Caveats
- **Date bug:** a start date on a Sunday gets its confirmation deadline one working day late, and 2030-02-31 is accepted as a date. The skill's rules check wrongly flags `timestamp()` as reading the clock (`cases.mjs:32`), and the final model uses hand-written date arithmetic instead.
- **Not run:** the 24-hour and 72-hour waits, which no parameter can shorten.
- **Independence:** after running the checks, I saw the start of the P3 evaluation of this scenario, including its scores, while looking up fixes. The evidence here comes only from this folder and my own reruns.

The full write-up is in `evaluation.md` and `evaluation.json` in the work folder. I changed nothing else in the repository and made no commits.
