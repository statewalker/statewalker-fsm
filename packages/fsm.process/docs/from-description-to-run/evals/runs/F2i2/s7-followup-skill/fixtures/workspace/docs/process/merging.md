# The merge gate

No pull request merges without one review by a fresh reviewer and a recorded verdict.

## Rubric

| severity | meaning | consequence |
| --- | --- | --- |
| critical | data loss, a hole, a broken release | fix, then re-verify (three passes at most) |
| high | wrong behaviour a user or a caller meets | fix, then merge |
| medium | a defect in a rare case | fix when cheap, else file an issue |
| low, below the gate | style, wording | accept |

Risk classes: a behaviour; b published APIs; c storage formats; d authority (who may do what); e the release path.

## Record

Post one comment on the pull request before merging:

```md
## Gate record

| finding | severity | class | action | reason |
| --- | --- | --- | --- | --- |
| F1 | high | a | fixed in <sha> | … |

<!-- gate: pass=<n> head=<sha> decision=<merge|waiting> -->
```

With no finding the table holds one row: `| none | – | – | merge | … |`.
