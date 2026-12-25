# The merge gate (fake)

Every pull request passes the gate before merging.

## Rubric
- class a: internal code only. class b: published APIs. class c: storage formats. class d: authority (who may do what). class e: the release path and deploys.
- Severities: critical (blocks merging, re-verify after the fix), high (fix before merging), medium, low, below-gate (noted only).
- A finding in class d that grants new authority is critical.

## The record
Post on the pull request, before merging, a comment:

    Gate record
    | finding | severity | fixed in |
    |---|---|---|
    <one row per finding>
    <!-- gate: <head sha> pass <n> -->

Each fix gets its row (`| <finding> | <severity> | <sha> |`) and its `<!-- gate: <sha> fixed <finding> -->` line.

Merge with `forge pr merge <repo>#<pr> --expected-head-sha <sha>` (squash).
