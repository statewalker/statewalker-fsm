# The merge gate

One fresh reviewer reads every pull request before it is merged; whoever drives the session judges the findings.

## Rubric

Judge what the pull request adds or makes worse, not what was there before.

- **critical**: must be fixed and reviewed again before merging. One of:
  - (a) data loss or corruption;
  - (b) a break of a published API that the version does not announce;
  - (c) a stored format that older versions can no longer read;
  - (d) a security hole, any newly granted authority included;
  - (e) a release that would publish the wrong thing or nothing.
- **high**: a wrong result on input a user can reach, or a check that fails open. Fixed before merging.
- **medium**: worth an issue. **low**: a remark.

Medium and low findings do not block a merge.

## The record

Before merging, post one comment on the pull request:

```md
## Gate record

| finding | severity | decision |
| --- | --- | --- |
| <the finding, one line> | <severity> | <fixed in <sha> / filed as #n / accepted: why> |

<!-- gate: pass head=<sha> passes=<n> critical=0 -->
```

A record without findings has the row `| none | - | - |`. Merge with the head commit the record names (`expectedHeadSha`; `--match-head-commit` in the GitHub CLI), squashed.
