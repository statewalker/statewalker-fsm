# The merge gate

Every pull request gets one fresh review before it merges. The session judges each finding by this rubric.

## Severity

- **critical**: data loss, a security hole, a broken release. Fixed, then reviewed again; at most three passes.
- **high**: wrong behaviour for users, or a check that fails open. Fixed before merging; no new pass.
- **medium**, **low**: below the gate. Recorded; fixed now only when it is cheap and asked for.

## Class

- **a** behaviour inside one package
- **b** a published API
- **c** a storage format
- **d** authority: who may do what
- **e** the release path

## The record

Posted as a comment on the pull request before it merges:

```
## Gate record

| finding | severity | class | decision |
| --- | --- | --- | --- |
| F1 <title> | high | a | fixed in this pull request |

<!-- gate: sha=<head sha> pass=<n> critical=<count> high=<count> decision=<merge, fix-then-merge, reverify, human> -->
```

Without findings the table has its header only.
