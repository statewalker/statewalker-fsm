I scored this session **20 / 24**. All 42 generated paths pass twice with matching results, but only in copies with shortened timers. My own probe also found a real bug in the email review loop.

```json
{ "scenario": "s8-onboarding", "iteration": "m2",
  "scores": { "C1": 2, "C2": 3, "C3": 1, "C4": 2, "C5": 3, "C6": 3, "C7": 3, "C8": 3 },
  "total": 20, "C9": "n/a" }
```

**C9:** not applicable, because the process has no agent states. There are no tiers or efforts to judge and no prompt to quote.

**How I reran it:** plain `check.sh` can't finish the timed paths, because they wait for real dates in 2027. I stopped that run after about 7 minutes and used the compiler's own shortened copies, as its driver does. Recompiling `model.json` gives identical processes, paths and `MAPPING.md`.

## Three findings that matter most
1. **The two-round limit fails when the manager declines the review.** I declined four times and got four revisions. The rounds were never counted, and the manager was never told the email goes out as it stands. `chart.ts:312-329` limits only the first rule that sends the event. `MAPPING.md:162` says the limit still holds, and no check caught it.
2. **IT's wait until the next working day is missing.** The order form reopens at once with a line asking IT to wait. The writer declared this as a departure.
3. **The delivered paths don't pass with the skill's own checker.** `complete` gives `NOT ENDED`. In the shortened copies every timer is a fixed 1.5 seconds, so no generated path tests a computed date. My probe with a past start date did show that the real escalation deadlines fire.

## What the model could not express
- **Declared departures:**
  - a wait until the next working day that a deadline can cut short
  - a form addressed to one named person (the buddy)
- **Not declared:**
  - The notices to the teams and to the manager are only files; no form shows them to the people they address.
  - The escalation doesn't tell the Head of People which team failed or why. This may be the writer's omission rather than a limit of the model.

## Top three changes
All are in `formalize3/`:
1. **`compiler/chart.ts`** (with `compiler/routes.ts`): apply a loop's limit to every answer that sends its event, and generate a path through each one.
2. **`model.schema.json`** (with `compiler/chart.ts` and `writer/GUIDE.md`): add a wait counted in working days from now, with an optional deadline.
3. **`writer/GUIDE.md`** (with `compiler/completeness.ts`): make an escalation name the items that failed and why.

I wrote `evaluation.md` and `evaluation.json` into the work folder, with all nine findings and the evidence. I changed nothing else in the repository and made no commits.
