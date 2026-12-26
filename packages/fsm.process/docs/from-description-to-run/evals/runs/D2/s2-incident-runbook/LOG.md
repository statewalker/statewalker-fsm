# LOG: D (compiler) run D2, s2-incident-runbook

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 70 | $0.5412 | claude-opus-5-6 | 0 |
| expert | 1 | 13 | $0.0764 | claude-sonnet-5-6 | 0 |
| fix | 1 | 32 | $0.616 | claude-opus-5-6 | 0 |
| final | 0 | 13 | $0 | - | 0 |

- wall time: 128 s; expert wait: 13 s; machine time: 115 s (1.9 min)
- agent calls: 3; cost: $1.23; tokens: in 26, out 11642, cache read 430423, cache write 56223
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 1
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 2
- questions to the owner: 2
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
17:54:50 scenario s2-incident-runbook tag D2 session 7616889a-21f7-464a-9efc-4041c6869262
17:54:50 start model
17:56:00 end model rc=0 (70s)
17:56:00 start expert
17:56:13 end expert rc=0 (13s)
17:56:13 start fix
17:56:45 end fix rc=0 (32s)
17:56:45 start final
17:56:58 end final rc=0
```

## Operations (writer)

```
1798307759 compile --check
1798307774 check.sh
1798307775 compile 
1798307791 check.sh
1798307791 compile
```

