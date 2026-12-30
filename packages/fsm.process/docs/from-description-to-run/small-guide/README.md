# The small guide

One program for all processes; the process itself is a plan (`plan.json`). Design: [../SMALL-GUIDE.md](../SMALL-GUIDE.md). **It did worse than a plain agent in its test and is not for use with real people:** [../evals/small-guide/README.md](../evals/small-guide/README.md).

- `PLAN-GUIDE.md` how to write a plan; `make-plan.ts` has an agent write one from a text; `plan.ts` checks it
- `shared/rules.ts` what follows from plan and records (pure code); `library/` the five processes; `guide.ts` starts them
- `agents.ts` read, write, check; `ask.ts` one call of a model
- `case.ts`, `page.ts` a case led by hand: `node run.mjs case.ts help`. It sends nothing

Known faults, not mended: somebody who answers, but not with the awaited fact, is reported as silent; what the plan has no fact for is not kept for later messages.
Tests: `npx vitest --run test/small-guide` (`SEEDS=1,40 STEPS=25,25` looks further).
