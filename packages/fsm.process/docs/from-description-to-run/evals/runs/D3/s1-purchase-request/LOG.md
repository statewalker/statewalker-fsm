# LOG: D (compiler) run D3, s1-purchase-request

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 36 | $0.435 | claude-opus-5-6 | 0 |
| expert | 1 | 13 | $0.0774 | claude-sonnet-5-6 | 0 |
| fix | 1 | 22 | $0.505 | claude-opus-5-6 | 0 |
| final | 0 | 14 | $0 | - | 0 |

- wall time: 85 s; expert wait: 13 s; machine time: 72 s (1.2 min)
- agent calls: 3; cost: $1.02; tokens: in 26, out 7273, cache read 426550, cache write 53615
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 1
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 1
- questions to the owner: 3
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
19:26:31 scenario s1-purchase-request tag D3 session 84c34f4d-9978-4a58-a20c-d95d2a035bc2
19:26:31 start model
19:27:07 end model rc=0 (36s)
19:27:07 start expert
19:27:20 end expert rc=0 (13s)
19:27:20 start fix
19:27:42 end fix rc=0 (22s)
19:27:42 start final
19:27:56 end final rc=0
```

## Operations (writer)

```
1798313226 compile --check
1798313246 check.sh
1798313247 compile
```

