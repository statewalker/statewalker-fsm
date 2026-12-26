# LOG: D (compiler) run D4, s2-incident-runbook

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 70 | $0.5253 | claude-opus-5-6 | 0 |
| expert | 1 | 10 | $0.0704 | claude-sonnet-5-6 | 0 |
| fix | 1 | 45 | $0.6622 | claude-opus-5-6 | 0 |
| final | 0 | 21 | $0 | - | 0 |

- wall time: 146 s; expert wait: 10 s; machine time: 136 s (2.3 min)
- agent calls: 3; cost: $1.26; tokens: in 26, out 12825, cache read 453735, cache write 56950
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 1
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 2
- questions to the owner: 2
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
20:04:04 scenario s2-incident-runbook tag D4 session e302fc6a-1d35-43fd-8824-70258e5152f6
20:04:04 start model
20:05:14 end model rc=0 (70s)
20:05:14 start expert
20:05:24 end expert rc=0 (10s)
20:05:24 start fix
20:06:09 end fix rc=0 (45s)
20:06:09 start final
20:06:30 end final rc=0
```

## Operations (writer)

```
1798315512 compile --check
1798315535 check.sh
1798315535 compile 
1798315545 check.sh
1798315546 compile
```

