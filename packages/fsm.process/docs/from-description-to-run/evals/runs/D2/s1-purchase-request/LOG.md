# LOG: D (compiler) run D2, s1-purchase-request

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 37 | $0.3916 | claude-opus-5-6 | 0 |
| expert | 1 | 12 | $0.0746 | claude-sonnet-5-6 | 0 |
| fix | 1 | 21 | $0.4519 | claude-opus-5-6 | 0 |
| final | 0 | 12 | $0 | - | 0 |

- wall time: 82 s; expert wait: 12 s; machine time: 70 s (1.2 min)
- agent calls: 3; cost: $0.92; tokens: in 26, out 7131, cache read 402732, cache write 47229
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 1
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 1
- questions to the owner: 3
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
17:52:04 scenario s1-purchase-request tag D2 session f3e0154e-51b7-4fc2-80f6-da6901ebfb76
17:52:04 start model
17:52:41 end model rc=0 (37s)
17:52:41 start expert
17:52:53 end expert rc=0 (12s)
17:52:53 start fix
17:53:14 end fix rc=0 (21s)
17:53:14 start final
17:53:26 end final rc=0
```

## Operations (writer)

```
1798307560 compile --check
1798307578 check.sh
1798307579 compile
```

