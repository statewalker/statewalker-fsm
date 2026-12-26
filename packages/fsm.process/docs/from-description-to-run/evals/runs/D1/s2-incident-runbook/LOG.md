# LOG: D (compiler) run D1, s2-incident-runbook

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 76 | $0.5352 | claude-opus-5-6 | 0 |
| expert | 1 | 15 | $0.0805 | claude-sonnet-5-6 | 0 |
| fix | 1 | 219 | $1.2279 | claude-opus-5-6 | 0 |
| final | 0 | 25 | $0 | - | 1 |

- wall time: 335 s; expert wait: 15 s; machine time: 320 s (5.3 min)
- agent calls: 3; cost: $1.84; tokens: in 46, out 18893, cache read 1182036, cache write 96806
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 2
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 4
- questions to the owner: 4
- final check by the driver: unverified (`logs/d/final-check.txt`, last line: check: findings (above))

## Driver log

```
16:14:27 scenario s2-incident-runbook tag D1 session 88490609-a4f8-4e3d-9e67-5087aa27dc28
16:14:27 start model
16:15:43 end model rc=0 (76s)
16:15:43 start expert
16:15:58 end expert rc=0 (15s)
16:15:58 start fix
16:19:37 end fix rc=0 (219s)
16:19:37 start final
16:20:02 end final rc=1
```

## Operations (writer)

```
1798301741 compile --check
1798301770 check.sh
1798301771 compile 
1798301782 check.sh
1798301782 compile 
1798301791 check.sh
1798301792 compile 
1798301939 compile --check
1798301939 check.sh
1798301939 compile
```

