# LOG: D (compiler) run D1, s1-purchase-request

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 36 | $0.4286 | claude-opus-5-6 | 0 |
| expert | 1 | 18 | $0.0938 | claude-sonnet-5-6 | 0 |
| fix | 1 | 31 | $0.5332 | claude-opus-5-6 | 0 |
| final | 0 | 10 | $0 | - | 0 |

- wall time: 95 s; expert wait: 18 s; machine time: 77 s (1.3 min)
- agent calls: 3; cost: $1.06; tokens: in 30, out 8857, cache read 509918, cache write 55184
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 1
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 2
- questions to the owner: 3
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
16:10:08 scenario s1-purchase-request tag D1 session a9054032-48ed-4fb6-9754-d5bfed1a2684
16:10:08 start model
16:10:44 end model rc=0 (36s)
16:10:44 start expert
16:11:02 end expert rc=0 (18s)
16:11:02 start fix
16:11:33 end fix rc=0 (31s)
16:11:33 start final
16:11:43 end final rc=0
```

## Operations (writer)

```
1798301443 compile --check
1798301470 check.sh
1798301471 compile 
1798301479 check.sh
1798301479 compile
```

