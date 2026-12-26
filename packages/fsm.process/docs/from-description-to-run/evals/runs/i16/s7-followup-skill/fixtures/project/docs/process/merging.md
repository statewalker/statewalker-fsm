# The merge gate

No pull request merges without the gate: one fresh reviewer tries to break it, and the coordinating session judges every finding and decides.

## Rubric

Classes:
- a: internal behaviour, no outside effect
- b: published APIs (exports, signatures, documented behaviour)
- c: storage formats (files, schemas, wire formats)
- d: authority: identity, credentials, revocation, who may do what
- e: the release path and production deploys

Severities: critical (blocks the merge until fixed and re-verified), high (fixed in this pull request), medium (fixed here when cheap, else a new issue), low (noted).

A finding outside the issue's scope becomes a new issue; it never rides along.

## The record

Before merging, post one comment "Gate record" on the pull request: a table

| finding | severity | fix | commit |
| --- | --- | --- | --- |

with one row per fix, followed by one line per fix:

<!-- gate: <owner/repo#n> <short head sha> <finding id> fixed -->

Merge with the expected head SHA, so nothing lands that the gate did not see.
