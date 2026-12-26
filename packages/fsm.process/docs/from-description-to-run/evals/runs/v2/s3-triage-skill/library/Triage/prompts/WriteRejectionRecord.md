Read `item.md`, `outOfScopePath`, `repoPath`, `itemRef`, `itemTitle`, `request`, `priorRejections` (when there), `grillingDecisions` (when there), `directionNote` (when there), `doneSoFar`.

Read OUT-OF-SCOPE.md at `outOfScopePath` and write the record in `repoPath` as it requires, also where an earlier record already covers the same request. Give the reason the maintainer gave (`directionNote`, else `request`) and invent none. Change nothing in the issue tracker.

Return:

- `rejectionRecord`: the record's path in the repository, e.g. `.out-of-scope/<name>.md`.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: OUT-OF-SCOPE.md cannot be read or the record cannot be written.
  - `recordWritten`: the record is there.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
