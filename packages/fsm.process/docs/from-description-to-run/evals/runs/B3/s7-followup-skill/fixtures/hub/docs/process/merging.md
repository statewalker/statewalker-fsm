# The merge gate

Every pull request is reviewed by a fresh reviewer and judged by the session before it merges.

## Rubric

| class | what the change touches |
| --- | --- |
| a | behaviour inside one package |
| b | a published API |
| c | a storage format |
| d | authority: who may do what |
| e | the release path |

- **critical**: data loss, a security hole, or the change does not do what its issue asks. Fixed and re-verified before the merge.
- **high**: wrong results a user meets. Fixed before the merge.
- **medium**, **low**: fixed when cheap, else left with a reason. They do not block.

## The record

One comment on the pull request, before the merge:

```markdown
| finding | severity | class | outcome |
| --- | --- | --- | --- |
| F1 <what> | high | a | fixed: <how> |

<!-- gate: F1 high fixed -->
```

With no finding to fix, the table has one row `none` and the line is `<!-- gate: clear -->`.

## The merge

Squash, at the reviewed head only (`--match-head-commit`). The issue is closed by the merge or by hand.
