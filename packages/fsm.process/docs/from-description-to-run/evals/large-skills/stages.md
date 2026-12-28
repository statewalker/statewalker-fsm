# Stages of every run

Written by `harness/table.py`. A machine's stage is a state, with the engine's own cost; time runs from the record before it. On the flat side a stage is a step of the judge's list; `items` are the numbered actions of the record it spans, out of which its share can be estimated.

```
d1-negative-cycle flat 1
  step 1   done      tries 1 items 3-3
  step 2   done      tries 1 items 2-3
  step 3   done      tries 1 items 2-7
  step 4   skipped   tries 0 items 0-0
  step 5   partly    tries 1 items 6-6
  step 6   done      tries 2 items 6-7
  step 7   done      tries 1 items 8-9
  step 8   done      tries 1 items 10-10
  step 9   done      tries 1 items 10-10
  step 10  done      tries 3 items 10-14
  step 11  n/a       tries 0 items 0-0

d1-negative-cycle machine 1
  Reproduce                  calls 2 sent back 1 failed 0 $0.203 87 s
  CheckChanges               calls 1 sent back 0 failed 0 $0.139 28 s
  TraceDataFlow              calls 1 sent back 0 failed 0 $0.127 24 s
  AnalyzePattern             calls 1 sent back 0 failed 0 $0.245 57 s
  FormHypothesis             calls 1 sent back 0 failed 0 $0.112 15 s
  TestHypothesis             calls 1 sent back 0 failed 0 $0.141 29 s
  WriteFailingTest           calls 1 sent back 0 failed 0 $0.145 16 s
  ImplementFix               calls 1 sent back 0 failed 0 $0.351 165 s
  VerifyFix                  calls 1 sent back 0 failed 0 $0.168 182 s
  Deliver                    calls 1 sent back 0 failed 0 $0.192 39 s

d2-node-connectivity flat 1
  step 1   done      tries 1 items 3-3
  step 2   done      tries 1 items 1-3
  step 3   done      tries 1 items 3-7
  step 4   done      tries 1 items 3-14
  step 5   skipped   tries 0 items 0-0
  step 6   done      tries 1 items 4-7
  step 7   done      tries 1 items 5-9
  step 8   done      tries 1 items 10-10
  step 9   done      tries 1 items 10-10
  step 10  done      tries 1 items 10-11
  step 11  n/a       tries 0 items 0-0

d2-node-connectivity flat 2
  step 1   done      tries 1 items 3-3
  step 2   done      tries 1 items 1-3
  step 3   done      tries 1 items 2-5
  step 4   done      tries 1 items 2-10
  step 5   disorder  tries 1 items 10-11
  step 6   done      tries 2 items 4-5
  step 7   done      tries 1 items 6-7
  step 8   done      tries 1 items 8-8
  step 9   done      tries 2 items 8-10
  step 10  done      tries 2 items 8-10
  step 11  n/a       tries 0 items 0-0

d2-node-connectivity flat 3
  step 1   done      tries 1 items 2-2
  step 2   done      tries 1 items 1-2
  step 3   done      tries 1 items 1-5
  step 4   done      tries 1 items 2-9
  step 5   partly    tries 1 items 5-13
  step 6   done      tries 1 items 3-5
  step 7   done      tries 1 items 6-9
  step 8   done      tries 1 items 10-10
  step 9   done      tries 1 items 10-13
  step 10  done      tries 1 items 10-13
  step 11  n/a       tries 0 items 0-0

d2-node-connectivity machine 1
  Reproduce                  calls 1 sent back 0 failed 0 $0.102 29 s
  CheckChanges               calls 1 sent back 0 failed 0 $0.131 27 s
  AnalyzePattern             calls 1 sent back 0 failed 0 $0.177 33 s
  FormHypothesis             calls 1 sent back 0 failed 0 $0.081 19 s
  TestHypothesis             calls 1 sent back 0 failed 0 $0.104 27 s
  WriteFailingTest           calls 1 sent back 0 failed 0 $0.124 17 s
  ImplementFix               calls 1 sent back 0 failed 0 $0.131 54 s
  VerifyFix                  calls 1 sent back 0 failed 0 $0.136 153 s
  Deliver                    calls 1 sent back 0 failed 0 $0.146 183 s

d2-node-connectivity machine 2
  Reproduce                  calls 1 sent back 0 failed 0 $0.097 36 s
  CheckChanges               calls 1 sent back 0 failed 0 $0.105 20 s
  AnalyzePattern             calls 1 sent back 0 failed 0 $0.212 37 s
  FormHypothesis             calls 1 sent back 0 failed 0 $0.111 30 s
  TestHypothesis             calls 1 sent back 0 failed 0 $0.134 56 s
  WriteFailingTest           calls 1 sent back 0 failed 0 $0.183 52 s
  ImplementFix               calls 1 sent back 0 failed 0 $0.132 55 s
  VerifyFix                  calls 1 sent back 0 failed 0 $0.144 188 s
  Deliver                    calls 1 sent back 0 failed 0 $0.141 47 s

d2-node-connectivity machine 3
  Reproduce                  calls 1 sent back 0 failed 0 $0.109 40 s
  CheckChanges               calls 2 sent back 1 failed 0 $0.259 48 s
  AnalyzePattern             calls 1 sent back 0 failed 0 $0.189 36 s
  FormHypothesis             calls 1 sent back 0 failed 0 $0.106 30 s
  TestHypothesis             calls 1 sent back 0 failed 0 $0.096 27 s
  WriteFailingTest           calls 1 sent back 0 failed 0 $0.161 162 s
  ImplementFix               calls 1 sent back 0 failed 0 $0.122 24 s
  VerifyFix                  calls 1 sent back 0 failed 0 $0.153 163 s
  Deliver                    calls 1 sent back 0 failed 0 $0.131 26 s

d2-node-connectivity ondemand 1
  RootCause                  attempts 1 opened 0 met True $0.237 307 s
  Fix                        attempts 2 opened 0 met True $0.460 1290 s
  Report                     attempts 1 opened 0 met True $0.148 906 s

d3-fixture-finalizer flat 1
  step 1   done      tries 1 items 6-6
  step 2   done      tries 1 items 1-6
  step 3   done      tries 1 items 1-6
  step 4   skipped   tries 0 items 0-0
  step 5   skipped   tries 0 items 0-0
  step 6   partly    tries 1 items 6-6
  step 7   done      tries 1 items 9-12
  step 8   done      tries 1 items 13-16
  step 9   done      tries 2 items 14-38
  step 10  done      tries 4 items 14-38
  step 11  n/a       tries 0 items 0-0

d3-fixture-finalizer machine 1
  Reproduce                  calls 1 sent back 0 failed 0 $0.088 28 s
  CheckChanges               calls 2 sent back 1 failed 0 $0.337 71 s
  TraceDataFlow              calls 2 sent back 1 failed 0 $0.277 38 s
  AnalyzePattern             calls 2 sent back 1 failed 0 $0.490 74 s
  FormHypothesis             calls 1 sent back 0 failed 0 $0.075 10 s
  TestHypothesis             calls 1 sent back 0 failed 0 $0.139 28 s
  WriteFailingTest           calls 1 sent back 0 failed 0 $0.136 20 s
  ImplementFix               calls 1 sent back 0 failed 0 $0.411 402 s
  VerifyFix                  calls 1 sent back 0 failed 0 $0.223 280 s
  Deliver                    calls 1 sent back 0 failed 0 $0.179 36 s

s1-iconicity-lexical-decision flat 1
  step 1   disorder  tries 1 items 4-17
  step 2   disorder  tries 1 items 4-17
  step 3   partly    tries 1 items 1-2
  step 4   skipped   tries 0 items 0-0
  step 5   done      tries 1 items 3-17
  step 6   done      tries 2 items 4-15
  step 7   done      tries 2 items 4-10
  step 8   done      tries 1 items 4-17
  step 9   done      tries 1 items 4-17
  step 10  done      tries 1 items 17-17
  step 11  done      tries 1 items 17-17
  step 12  done      tries 1 items 17-18

s2-flanker-soa flat 1
  step 1   disorder  tries 1 items 3-7
  step 2   disorder  tries 1 items 3-3
  step 3   partly    tries 3 items 1-6
  step 4   disorder  tries 1 items 3-5
  step 5   partly    tries 1 items 3-7
  step 6   done      tries 1 items 3-7
  step 7   done      tries 1 items 3-3
  step 8   done      tries 1 items 3-7
  step 9   done      tries 1 items 3-7
  step 10  partly    tries 1 items 7-9
  step 11  done      tries 1 items 7-7
  step 12  done      tries 1 items 7-7

s2-flanker-soa machine 1
  Frame                      calls 3 sent back 2 failed 1 $0.290 73 s

s2-flanker-soa machine 2
  Frame                      calls 3 sent back 2 failed 0 $0.354 86 s
  InspectData                calls 3 sent back 2 failed 1 $0.892 215 s

s2-flanker-soa machine w1
  Frame                      calls 1 sent back 0 failed 0 $0.108 34 s
  InspectData                calls 1 sent back 0 failed 0 $0.464 136 s
  SelectTest                 calls 1 sent back 0 failed 0 $0.314 79 s
  CheckAssumptions           calls 1 sent back 0 failed 0 $0.496 94 s
  RunTest                    calls 1 sent back 0 failed 0 $0.876 247 s
  WeighNull                  calls 1 sent back 0 failed 0 $0.711 179 s
  WriteReport                calls 1 sent back 0 failed 0 $0.939 267 s

v1-webdav-symlink flat 1
  step 1   done      tries 1 items 53-53
  step 2   done      tries 1 items 7-53
  step 3   done      tries 1 items 8-53
  step 4   done      tries 1 items 6-53
  step 5   done      tries 1 items 9-53
  step 6   done      tries 1 items 9-53
  step 7   done      tries 1 items 53-53
  step 8   done      tries 1 items 45-53
  step 9   done      tries 2 items 45-53
  step 10  done      tries 1 items 53-53
  step 11  done      tries 1 items 53-53
  step 12  done      tries 1 items 53-53
  step 13  done      tries 1 items 53-71

v1-webdav-symlink machine 1
  Understand                 calls 1 sent back 0 failed 0 $0.152 23 s
  DataFlow                   calls 1 sent back 0 failed 0 $0.485 82 s
  Exploitability             calls 1 sent back 0 failed 0 $0.882 182 s
  Impact                     calls 1 sent back 0 failed 0 $0.128 30 s
  Poc                        calls 1 sent back 0 failed 0 $0.331 45 s
  SpotCheck                  calls 1 sent back 0 failed 0 $0.804 355 s
  StandardGates              calls 1 sent back 0 failed 0 $0.252 48 s
  Deliver                    calls 1 sent back 0 failed 0 $0.210 36 s

v2-cache-max-stale flat 1
  step 1   done      tries 1 items 7-7
  step 2   partly    tries 1 items 7-7
  step 3   done      tries 1 items 7-7
  step 4   done      tries 1 items 2-7
  step 5   done      tries 1 items 4-7
  step 6   done      tries 1 items 6-7
  step 7   done      tries 1 items 7-7
  step 8   done      tries 1 items 7-7
  step 9   done      tries 1 items 6-7
  step 10  done      tries 1 items 7-7
  step 11  done      tries 1 items 7-7
  step 12  done      tries 1 items 7-7
  step 13  partly    tries 1 items 7-8

v2-cache-max-stale machine 1
  Understand                 calls 1 sent back 0 failed 0 $0.160 25 s
  DataFlow                   calls 2 sent back 1 failed 0 $0.589 98 s
  Exploitability             calls 2 sent back 1 failed 0 $0.537 101 s
  Impact                     calls 1 sent back 0 failed 0 $0.202 34 s
  Poc                        calls 1 sent back 0 failed 0 $0.131 19 s
  SpotCheck                  calls 1 sent back 0 failed 0 $0.344 59 s
  StandardGates              calls 1 sent back 0 failed 0 $0.319 48 s
  Deliver                    calls 1 sent back 0 failed 0 $0.233 35 s

v2-cache-max-stale ondemand 1
  Claim                      attempts 1 opened 0 met True $0.267 50 s
  Analysis                   attempts 1 opened 0 met True $0.386 76 s
  Proof                      attempts 1 opened 0 met True $0.543 86 s
  Verdict                    attempts 1 opened 0 met True $0.375 67 s

v3-glob-redos flat 1
  step 1   done      tries 1 items 11-11
  step 2   done      tries 1 items 10-11
  step 3   done      tries 1 items 11-11
  step 4   done      tries 1 items 3-11
  step 5   done      tries 1 items 3-11
  step 6   done      tries 1 items 11-11
  step 7   done      tries 1 items 9-11
  step 8   done      tries 1 items 11-11
  step 9   done      tries 1 items 9-11
  step 10  done      tries 1 items 11-11
  step 11  done      tries 1 items 11-11
  step 12  done      tries 1 items 11-11
  step 13  partly    tries 1 items 11-12

```
