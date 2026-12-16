# The merge gate

Every pull request is reviewed by a fresh reviewer and judged by the coordinator before it merges.

## Rubric

Classes:
- a: data loss or corruption
- b: a published API changes incompatibly
- c: a storage format changes
- d: authority: requests get access they did not have (identity, credentials, revocation)
- e: the release path (publish job, tokens, versions)

Severities: `critical` (class d always; any finding that loses data or opens access), `high`,
`medium`, `low`. The gate is at `high`: `medium` and `low` are "below the gate" and do not block,
except that a finding that fails open is upgraded to `high`.

Decisions:
- nothing at or above the gate: **merge**;
- `high` findings: **fix**, then merge without another review;
- a `critical` finding: **fix, then re-verify** (a pass reviewing only the fix diff); at most
  three passes, after which the pull request stays open as `Waiting on human`;
- evidence that does not go through the production path: the reviewer **reproduces** it first.

## Record

Before merging, post one comment on the pull request:

```
Gate record
| Finding | Severity | Class | Resolution |
| F1 | high | - | fixed in <sha> |
<!-- gate: pass=<n> decision=<merge|fix|reverify> head=<sha> -->
```

The gate line is the last line. A pull request with no finding has the header row only.
Merge with `gh pr merge <n> --repo <repo> --squash --match-head-commit <gated head>`.
