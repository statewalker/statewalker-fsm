# The merge gate

Every pull request gets one fresh review. Findings carry a rubric class:

- a: correctness inside the change; b: published APIs; c: storage formats; d: authority (a request
  gets a right it did not have); e: the release path.

Severity: critical (blocks: fix and re-verify), high (fix before merging), medium, low.
A merge needs every critical finding fixed and re-verified (at most three passes) and the high ones
fixed. The record posted on the pull request before merging:

| finding | severity | fix |
| --- | --- | --- |
| F1 | high | what was changed |

followed by one line `<!-- gate: <pr> <sha> <findings fixed> -->`. Merge only with
`--expected-head-sha` set to the head the gate passed.
