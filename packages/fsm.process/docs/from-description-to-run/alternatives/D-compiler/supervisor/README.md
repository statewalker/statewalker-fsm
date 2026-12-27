# Prototype P5: a supervisor over D's compiler

Results and verdicts: [prototypes/supervisor-RESULTS.md](../../../prototypes/supervisor-RESULTS.md). The contract
format and the escalation rules the agents are given: [GUIDE.md](GUIDE.md).

```sh
SUP=packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/supervisor
BUDGET=8 node $SUP/driver.mjs run P5 s8-onboarding           # the run, in $SCRATCH/p5/P5/s8-onboarding, recorded in .rec/
node $SUP/driver.mjs continue <W> Merge 4                     # go on from a state (after a tooling fault is fixed)
node $SUP/stage.mjs <W>                                       # stage into evals/runs/P5/<scenario>/
SCRATCH=... $SUP/eval.sh P5 s8-onboarding                     # D's evaluator, with a note on what made the folder
node $SUP/driver.mjs replay <W> <new W> && $SUP/compare.sh <W> <new W>   # P6: no agent, then compare
```

Env: `SUP_MODEL`, `PART_MODEL` (both `opus`), `EXPERT_MODEL` (`sonnet`), `BUDGET` (USD; agent calls past it are
skipped and recorded as skipped).
