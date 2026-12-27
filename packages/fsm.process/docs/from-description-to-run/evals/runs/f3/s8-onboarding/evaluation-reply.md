The evaluation of s8-onboarding (f3) is done: **19 / 24**. I wrote `evaluation.md` and `evaluation.json` into the work folder, changed nothing else in the repository, and made no commits.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | Total | C9 |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 2 | 2 | 2 | 2 | 3 | 3 | 2 | **19** | n/a (no agent states) |

**C2 is a judgement call.** Run as delivered, only 14 of 35 paths pass, and only 2 of the 10 expected ones. The other 21 wait on real timers, mostly for dates in 2030. In the compiler's own copies with shortened timers, 34 of 35 pass, including all 10 expected paths. A strict reading of "rerun on a fresh home" would score C2 at 0.

I ran the as-delivered check with a 20 s limit per path, because the default 300 s was too slow. Both copies gave the same results, and all 35 traces from the shortened-timer copies were identical.

## Findings that matter most
1. **Deadline paths are wrong or missing.**
   - `survey-survey-overdue` fails because its only survey answer is played on the first visit. Addressing that answer to the second visit makes it pass.
   - No path lets a team miss the five-working-day deadline; every escalation comes from a team declining. My own test shows the deadline itself works.
2. **Three teams share one child process.** IT, Facilities and Payroll are one `Prepare` process with a switch on the team. The expectations ask for three different children.
3. **A declined withdrawal can't be repeated during the parallel work.** If People Ops declines that card once, it is not offered again, so the offer can no longer be withdrawn at that stage. My test run stayed open. The reason typed for a withdrawal is never kept either.

## What the model could not express
- **Declared as departures:**
  - Public holidays are not known.
  - The stock retry ignores weekends.
  - Escalation can be noticed up to a day late while IT waits for stock.
  - Forms go to roles, not to named people.
  - Teams cannot work while a late request is being decided.
  - Declining to assign a buddy or hold the follow-up cancels the run after day one.
- **Not declared:**
  - One spawn cannot start different child processes.
  - The withdrawal gap in finding 3.
  - Escalation does not say whether a team refused or ran out of time.

The survey deadline is also listed as a departure, but it is a compiler fault.

## Top three compiler changes
All paths are under `formalize3/`.
1. **`compiler/artifacts.ts` and `compiler/routes.ts`:** address answers given after a missed deadline to the right visit, and generate a path for each child deadline.
2. **`model.schema.json`, `compiler/chart.ts` and `writer/GUIDE.md`:** let one spawn start several different processes, and tell the writer that different owners doing different work are different children.
3. **`compiler/chart.ts` (`offeredAgain`):** offer the withdrawal card again during a spawn without restarting the children, and store the reason.
