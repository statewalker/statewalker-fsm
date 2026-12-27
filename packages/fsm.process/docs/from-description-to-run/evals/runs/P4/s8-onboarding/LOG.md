# LOG: prototype P4, s8-onboarding

This run was made by the prototype driver (`prototypes/p34/p34.sh`): D's pipeline with the extended model, one writer call, the expert, then at most two resumed fix rounds fed the driver's short findings (one line each); the writer ran only compile.ts --check, the driver ran every check. The writer worked in a folder outside the checkout, with a copy of the D folder and nothing of `evals/`. Costs are each call's own (a resumed or forked call's total less its base's). Validate and check runs below are the writer's.

| stage | calls | sec | cost (own) | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 220 | $1.2769 | claude-opus-5-6 | ok |
| expert | 1 | 21 | $0.0980 | claude-sonnet-5-6 | ok |
| p4r1 | 1 | 142 | $0.5787 | claude-opus-5-6 | ok |
| p4r2 | 1 | 44 | $0.2230 | claude-opus-5-6 | ok |

- machine time: 427 s; agent calls: 4; cost: $2.18
- validate attempts (the writer's compile.ts --check runs): 5
- check runs (the writer's check.sh runs): 0
- final check by the driver: check: ok
