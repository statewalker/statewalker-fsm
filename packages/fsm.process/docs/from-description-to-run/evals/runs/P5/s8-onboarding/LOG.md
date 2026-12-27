# LOG: P5 (a supervisor over D's compiler), P5, s8-onboarding

Made by `alternatives/D-compiler/supervisor/driver.mjs`, not a skill session: a supervisor session (one session, resumed) writes the top model and a contract per child process; one part session per contract writes that child, at the same time, and escalates what its contract lacks; the supervisor answers (from its context or through the expert); code merges the parts, compiles with D's compiler and runs D's `check.sh`; the supervisor fixes the merged model once. Per-call costs are the call's own (a resumed session's cumulative total less the previous call's).

| # | call | model | sec | cost | turns | exit |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | supervise | claude-opus-5-6 | 176 | $1.0359 | 13 | 0 |
| 2 | expert | claude-sonnet-5-6 | 22 | $0.1073 | 4 | 0 |
| 3 | settle | claude-opus-5-6 | 79 | $0.4214 | 5 | 0 |
| 4 | part-Preparation | claude-opus-5-6 | 73 | $0.6502 | 10 | 0 |
| 5 | fix | claude-opus-5-6 | 35 | $0.6373 | 2 | 0 |

- wall time: 653 s; expert waits: 22 s; machine time: 631 s (10.5 min); agent time summed over calls (parts in parallel): 384 s
- agent calls: 5; cost: $2.85
- parts: Preparation; escalations: 0 (0 questions); rounds: 0; contract changes: 0
- questions to the owner: 4 first, 0 from escalations
- after the merge: 0 contract faults, 51 finding lines (`findings.txt`)
- validate attempts (`compile.ts --check`, all sessions): 5; check runs (`check.sh`, all sessions): 3
- final check by the driver: verified (`logs/p5/final-check.txt`)

## Driver events

```
1 Supervise -> modelled
2 Ask -> answered
3 Settle -> settled
4 Parts -> allDone
5 Merge -> findings
6 Fix -> fixed
7 Final -> verified
```

## Driver log

```
03:34:45 call 1 supervise (opus)
03:37:41 call 1 supervise: rc=0 176s $1.0359 (spent $1.04); changed 5
03:37:41 Supervise -> modelled
03:37:41 call 2 expert (sonnet)
03:38:03 call 2 expert: rc=0 22s $0.1073 (spent $1.14); changed 1
03:38:03 Ask -> answered
03:38:03 call 3 settle (opus, resumed)
03:39:21 call 3 settle: rc=0 79s $0.4214 (spent $1.56); changed 4
03:39:21 Settle -> settled
03:39:21 call 4 part-Preparation (opus)
03:40:34 call 4 part-Preparation: rc=0 73s $0.6502 (spent $2.21); changed 2
03:40:34 Parts -> allDone
03:40:42 Merge -> findings
03:40:42 call 5 fix (opus, resumed)
03:42:36 call 5 fix: rc=0 114s $0.5127 (spent $2.73); changed 15
03:42:36 Fix -> fixed
03:42:44 Final -> unverified
03:44:10 continue from Merge: 4 events and 4 calls kept ($2.21)
03:44:37 Merge -> findings
03:44:38 call 5 fix (opus, resumed)
03:45:13 call 5 fix: rc=0 35s $0.6373 (spent $2.85); changed 1739
03:45:13 Fix -> fixed
03:45:38 Final -> verified
```
