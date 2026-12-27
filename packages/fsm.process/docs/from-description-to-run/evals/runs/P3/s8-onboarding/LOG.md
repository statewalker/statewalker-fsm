# LOG: prototype P3, s8-onboarding

This run was made by the prototype driver (`prototypes/p34/p34.sh`): D's pipeline with the extended model, one writer call, the expert, one resumed fix call in which the writer runs check.sh itself (D's prompt-2). The writer worked in a folder outside the checkout, with a copy of the D folder and nothing of `evals/`. Costs are each call's own (a resumed or forked call's total less its base's). Validate and check runs below are the writer's.

| stage | calls | sec | cost (own) | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 220 | $1.2769 | claude-opus-5-6 | ok |
| expert | 1 | 21 | $0.0980 | claude-sonnet-5-6 | ok |
| p3fix | 1 | 438 | $0.7260 | claude-opus-5-6 | ok |

- machine time: 679 s; agent calls: 3; cost: $2.10
- validate attempts (the writer's compile.ts --check runs): 3
- check runs (the writer's check.sh runs): 3
- final check by the driver: check: ok
