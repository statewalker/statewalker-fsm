# LOG: D (compiler) run D4, s8-onboarding

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 164 | $0.9428 | claude-opus-5-6 | 0 |
| expert | 1 | 15 | $0.0829 | claude-sonnet-5-6 | 0 |
| fix | 1 | 436 | $1.561 | claude-opus-5-6 | 0 |
| final | 0 | 23 | $0 | - | 0 |

- wall time: 638 s; expert wait: 15 s; machine time: 623 s (10.4 min)
- agent calls: 3; cost: $2.59; tokens: in 36, out 31488, cache read 985028, cache write 112487
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 3
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 3
- questions to the owner: 3
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
19:55:04 scenario s8-onboarding tag D4 session 14087f11-ae66-4a80-a8e0-0092067ec0dd
19:55:04 start model
19:57:48 end model rc=0 (164s)
19:57:48 start expert
19:58:03 end expert rc=0 (15s)
19:58:03 start fix
20:05:19 end fix rc=0 (436s)
20:05:19 start final
20:05:42 end final rc=0
```

## Operations (writer)

```
1798315054 compile --check
1798315063 compile --check
1798315066 compile --check
1798315085 check.sh
1798315086 compile 
1798315138 check.sh
1798315139 compile 
1798315491 check.sh
1798315492 compile
```

