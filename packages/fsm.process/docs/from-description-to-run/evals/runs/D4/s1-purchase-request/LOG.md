# LOG: D (compiler) run D4, s1-purchase-request

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 36 | $0.3907 | claude-opus-5-6 | 0 |
| expert | 1 | 8 | $0.0665 | claude-sonnet-5-6 | 0 |
| fix | 1 | 33 | $0.4559 | claude-opus-5-6 | 0 |
| final | 0 | 12 | $0 | - | 0 |

- wall time: 89 s; expert wait: 8 s; machine time: 81 s (1.4 min)
- agent calls: 3; cost: $0.91; tokens: in 24, out 6594, cache read 379322, cache write 47645
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 1
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 2
- questions to the owner: 2
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
20:17:39 scenario s1-purchase-request tag D4 session 3c519712-6943-4bb2-9b89-f4a56c0deb0e
20:17:39 start model
20:18:15 end model rc=0 (36s)
20:18:15 start expert
20:18:23 end expert rc=0 (8s)
20:18:23 start fix
20:18:56 end fix rc=0 (33s)
20:18:56 start final
20:19:08 end final rc=0
```

## Operations (writer)

```
1798316294 compile --check
1798316305 check.sh
1798316305 compile 
1798316321 check.sh
1798316321 compile
```

