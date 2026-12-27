P3 on s8-onboarding scores **19 / 24**. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 2, "C3": 1, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 3 }, "total": 19, "C9": "n/a (no agent states)" }
```

- **Rerun:** all 46 session paths pass on both fresh copies, with the same ends, routes, variables, child counts and Markdown files. They cover 8 of the 10 minimum paths.
- **C9:** every step is a form, a decision or code. So there was no real-agent run, no tier or effort to list, and no "Where this state sits" section to quote.
- **Independence:** I read D3's evaluation of this scenario before scoring, so the two are not independent.

## Three findings that matter most
1. **Neither escalation path is tested, yet the check prints `check: ok`.** The generator dropped both the "new start date" and the "cancel" path. The chart itself is right: my own three escalation paths pass, including one where only the late team is asked again.
2. **The source's waits are only words in forms.** IT's retry the next working day, the email's send date, day one and the end of the week all open at once.
3. **A withdrawn offer does not cancel at any point.** When IT reports a withdrawal, the run stays open until Facilities and Payroll answer or their deadline passes.

Also, 21 of the 46 paths repeat another path's answers, and `MAPPING.md` is wrong about what some of them cover. `request-requested-buddy-else` should leave the buddy out but names one.

## What the model could not express
- **Declared as departures:**
  - a wait with nobody to answer;
  - an event that interrupts the run from any step;
  - a form for one particular person (the buddy form goes to a role).
- **Not declared:** three different child processes in one parallel group. IT, Facilities and Payroll share one child that branches on `owner`, with a single `confirmed` end.
- **Declared, but not what happens:** the departure says IT is asked again "with a note to try the next working day". The reopened form shows no such note.

## Top three changes
All files are under `alternatives/D-compiler/`.

1. **`compiler/artifacts.ts`, the `missing` branch:** try every way a child can miss the join, including a passed deadline, and keep the one that fits the route. It now always takes the cheapest, a decline. This would cover both missing paths and could raise C2 to 3.
2. **`model.schema.json`, with `compiler/chart.ts` and `writer/GUIDE.md`:** add a `wait` step built on the timers the engine already has. This would help C3 and C4.
3. **`model.schema.json` and `compiler/chart.ts`:** add a process-level cancel that is open during every step before day one and stops the parallel work at once. This would help C3.
