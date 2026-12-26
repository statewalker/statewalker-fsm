The D4 `s8-onboarding` run scores **19 / 24**. C9 does not apply, because the library has no agent states. All 21 generated paths pass, with identical traces on two fresh copies. I also ran eight probe paths of my own; five passed and three exposed withdrawal faults.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 1, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 },
  "total": 19, "C9": "n/a (no agent states)" }
```

- **C2:** 9 of the 10 minimum paths are covered. Withdrawal during the parallel work has no path.
- **C3:** withdrawal at any point is only partly modelled, and three waits in the source are only text in a form.
- **C8:** 3 validate attempts, 3 check runs and 10.4 minutes of machine time, with no dead end.

## The three findings that matter most
1. **A withdrawn offer does not stop the process.** Recorded on Payroll's contract form, it ends only that child; the IT and Facilities forms stay open. The Head of People then sees "payroll: NOT confirmed", with no mention of the withdrawal.
2. **Waits are missing.** IT's retry the next working day, the send three working days before the start, and the end-of-week survey all open at once. The five-day confirmation deadline is a real timer and works, including after a moved start date.
3. **The withdrawal box cannot be used alone.** Ticking only that box is refused on both forms I tried, the welcome email and the contract, because their other fields stay required. The generated paths hide this by always filling in every field.

The generated paths also have gaps:
- None lets a deadline expire.
- Two repeat `complete` with the same answers.
- The moved-date path does not check that teams already confirmed are skipped.

## What the model could not express
- **Declared departures:**
  - withdrawal while another person's form is open
  - IT's next-day retry
  - the send day, day one and the end of the week
  - a form for one named person, which is harmless here
- **Limits of the compiler, not the engine:** the skill's `reference/shapes.md` and `reference/waits.md` already give shapes for the first three.
- **Not declared:** the unusable withdrawal box, the lost withdrawal reason, and a withdrawal still offered after the buddy declines on day one.

## Top three compiler changes
Paths are under `alternatives/D-compiler/`.
1. **Cancel at any point:** add a process-level `cancelAnytime` that puts a withdrawal form on every waiting step. Change `model.schema.json` and `compiler/chart.ts`, with one path per kind of step in `compiler/routes.ts`. This would raise C2, C3 and C4.
2. **A `wait` step kind:** compile it to a timer the test paths can shorten. Change `model.schema.json` and `compiler/chart.ts`, and in `writer/GUIDE.md` stop listing pure waits as departures. This would raise C3 and C4.
3. **Required fields per answer:** require only the fields the chosen answer needs in `compiler/chart.ts`, and have `compiler/artifacts.ts` fill in only those. This makes the withdrawal box usable and stops the paths hiding the fault.

I wrote `evaluation.md` and `evaluation.json` to the work folder, with seven findings and their fixes. I changed nothing else in the repository and made no commits.
