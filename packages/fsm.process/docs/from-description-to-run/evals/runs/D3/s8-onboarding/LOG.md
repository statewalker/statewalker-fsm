# LOG: D (compiler) run D3, s8-onboarding

This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.

| stage | calls | sec | cost | models | exit |
| --- | --- | --- | --- | --- | --- |
| model | 1 | 169 | $0.9 | claude-opus-5-6 | 0 |
| expert | 1 | 18 | $0.0952 | claude-sonnet-5-6 | 0 |
| fix | 1 | 488 | $1.9015 | claude-opus-5-6 | 0 |
| final | 0 | 82 | $0 | - | 0 |

- wall time: 757 s; expert wait: 18 s; machine time: 739 s (12.3 min)
- agent calls: 3; cost: $2.9; tokens: in 52, out 40001, cache read 1732976, cache write 118141
- validate attempts (the writer's `compile.ts --check` runs, the model's schema and semantics): 3
- check runs (the writer's `check.sh`: compile, validate --strict, layers, generated paths): 6
- questions to the owner: 3
- final check by the driver: verified (`logs/d/final-check.txt`, last line: check: ok)

## Driver log

```
19:01:59 scenario s8-onboarding tag D3 session 5809fd06-e58d-4ee1-93c9-f56804dec62b
19:01:59 start model
19:04:48 end model rc=0 (169s)
19:04:48 start expert
19:05:06 end expert rc=0 (18s)
19:05:06 start fix
19:13:14 end fix rc=0 (488s)
19:13:14 start final
19:14:36 end final rc=0
```

## Operations (writer)

```
1798311884 compile --check
1798311938 check.sh
1798311939 compile 
1798311950 check.sh
1798311951 compile 
1798311961 check.sh
1798311962 compile 
1798312065 compile --check
1798312068 check.sh
1798312068 compile 
1798312160 compile --check
1798312175 check.sh
1798312176 compile 
1798312271 compile 
1798312299 check.sh
1798312300 compile
```

