# LOG: D (compiler) run D1, s8-onboarding

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 165 | $0.8835 | claude-opus-5-6 | 0 |
| expert | 1 | 16 | $0.0844 | claude-sonnet-5-6 | 0 |
| fix | 1 | 540 | $1.9653 | claude-opus-5-6 | 0 |
| final | 0 | 340 | $0 | - | 1 |

- wall time: 1061 s; expert wait: 16 s; machine time: 1045 s (17.4 min)
- agent calls: 3; cost: $2.93; tokens: in 50, out 43358, cache read 1643092, cache write 117253
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 5
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 4
- questions to the owner: 4
- final check by the driver: unverified (`logs/d/final-check.txt`, last line: check: findings (above))

## Driver log

```
16:47:41 scenario s8-onboarding tag D1 session eaa2e7bb-1093-4fb6-98d2-948941595d17
16:47:41 start model
16:50:26 end model rc=0 (165s)
16:50:26 start expert
16:50:42 end expert rc=0 (16s)
16:50:42 start fix
16:59:42 end fix rc=0 (540s)
16:59:42 start final
17:05:22 end final rc=1
```

## Operations (writer)

```
1798303824 compile --check
1798303844 check.sh
1798303845 compile 
1798303921 compile --check
1798303921 check.sh
1798303921 compile 
1798303950 compile --check
1798303950 check.sh
1798303951 compile 
1798303983 compile --check
1798303983 check.sh
1798303983 compile 
1798304375 compile --check
```

