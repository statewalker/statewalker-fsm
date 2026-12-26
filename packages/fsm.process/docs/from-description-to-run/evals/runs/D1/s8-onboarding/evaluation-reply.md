The compiled process mostly works, but its delivered test paths don't: only 1 of the 14 generated paths ends. I wrote 11 paths by hand against the same library, and all 11 reached the expected end. The fault is in the compiler's path generator, not the model.

```json
{ "scenario": "s8-onboarding", "iteration": "D1",
  "scores": { "C1": 3, "C2": 0, "C3": 1, "C4": 2, "C5": 2, "C6": 3, "C7": 3, "C8": 2 },
  "total": 16, "C9": "n/a" }
```

- **C2 (0):** the one path that passes, `offer-at-request-cancelled`, is not among the ten expected paths.
- **C7 (3):** two fresh copies behaved the same on all 14 paths, but 13 of those stall in the same place both times. My 11 paths also matched across two copies.
- **C8 (2):** the writer made 5 validate attempts and 4 check runs, and machine time was 17.4 minutes. The run ended `unverified`.
- **C9 (n/a):** the process has no agent states, so there are no tiers or efforts to judge and no agent prompt to quote.

I ran the two copies at the same time, 7 paths at once, instead of one after the other. Each path has its own home folder and I kept the default time limit.

## What the model could not express
- **Waits:** "the next working day", "three working days before", "on day one" and "at the end of the week" are only text in forms that open at once. My `wait-once` path never waits.
- **Withdrawal at any point:** People Ops cannot record a withdrawn offer while the teams are working, unless a team declines or the deadline passes.
- **Three different children:** the teams are three routes of one child process, because a spawn starts only one kind of process.
- **One particular person:** a form addresses a role, not this buddy or this manager.

The first, second and fourth are declared as departures. The third is mentioned there only as the reason the paths fail.

## Three findings that matter most
These target the compiler, since no session followed the skill.
1. **Wrong answers for the teams and the request:** every team is answered along IT's route, so the Facilities and Payroll forms are never answered. Paths that need an incomplete request submit a complete one.
2. **Missing coverage:** escalation, a moved date and out of stock get no generated path. A silent cap of 14 also cuts five routes, including the one with no buddy named.
3. **One refusal cancels the other teams:** when Facilities declined in my rerun, IT and Payroll were cancelled mid-work and had to start again.

## Top three changes
1. **`compiler/artifacts.ts` and `compiler/routes.ts`:** answer each child along the route its own parameters select. Also carry a decision's example back through `has(answer.x) ? … : ""`. Together these address all 13 failing paths.
2. **`model.schema.json`, `compiler/chart.ts` and `writer/GUIDE.md`:** add a `wait` step that compiles to a timer.
3. **`model.schema.json` and `compiler/chart.ts`:** add `interrupts`, compiled to the withdraw form that the skill's `reference/shapes.md` already describes.

`evaluation.md` and `evaluation.json` are in the work folder, with all 11 findings. I changed nothing else in the repository and made no commits.
