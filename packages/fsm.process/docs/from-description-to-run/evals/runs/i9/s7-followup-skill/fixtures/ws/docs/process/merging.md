# The merge gate

Every pull request passes the gate before it merges: one fresh reviewer tries to break it, the coordinator judges
each finding by the rubric, and the record is posted on the pull request before the merge.

## Rubric (severity classes)
- critical: class d: the change newly grants authority to requests that did not have it (identity, credentials,
  revocation), or loses data. Fix, then re-verify (at most three passes).
- high: a defect on the production path; a "below the gate" note that fails open.
- medium: a defect with a workaround; a missing test of a changed path.
- low / belowGate: style and notes; recorded, not blocking.
- class b: published APIs; class c: storage formats; class e: the release path.

Evidence counts only through the production path: a test that calls a handler directly instead of going through
the real transport is not evidence for a fix.

## Record
For each fix, one record row `| <finding> | <severity> | fixed in <commit> |` and one line `<!-- gate: <finding> <severity> fixed -->`.
A clean pass posts `| - | - | clean pass at <sha> |` and `<!-- gate: clean -->`.
Merge with the expected head SHA only.
