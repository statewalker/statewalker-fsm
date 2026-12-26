# LOG: D (compiler) run D2, s8-onboarding

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 166 | $0.9306 | claude-opus-5-6 | 0 |
| expert | 1 | 17 | $0.0886 | claude-sonnet-5-6 | 0 |
| fix | 1 | 655 | $2.3123 | claude-opus-5-6 | 0 |
| final | 0 | 273 | $0 | - | 1 |

- wall time: 1111 s; expert wait: 17 s; machine time: 1094 s (18.2 min)
- agent calls: 3; cost: $3.33; tokens: in 44, out 47582, cache read 1801373, cache write 147181
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 4
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 4
- questions to the owner: 5
- final check by the driver: unverified (`logs/d/final-check.txt`, last line: check: findings (above))

## Driver log

```
18:08:31 scenario s8-onboarding tag D2 session f5f0a2f2-0a13-490c-98b6-a04a83117ad3
18:08:31 start model
18:11:17 end model rc=0 (166s)
18:11:17 start expert
18:11:34 end expert rc=0 (17s)
18:11:34 start fix
18:22:29 end fix rc=0 (655s)
18:22:29 start final
18:27:02 end final rc=1
```

## Operations (writer)

```
1798308674 compile --check
1798308697 check.sh
1798308697 compile 
1798308809 compile --check
1798308808 check.sh
1798308809 compile 
1798309072 compile --check
1798309071 check.sh
1798309072 compile 
1798309072 compile 
1798309196 compile --check
1798309202 compile 
1798309235 check.sh
1798309235 compile
```

