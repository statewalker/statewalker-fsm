Read `earlierRecords`, `outOfScopePath`, `repoPath`, `itemRef`, `itemTitle`, `settledState`, `doneSoFar`.

Read OUT-OF-SCOPE.md at `outOfScopePath` and treat each record of `earlierRecords` in `repoPath` as it requires for a request that is now accepted. Where it does not say, remove a record that is only about this request and update one that also covers others.

Return:

- `revisedRecords`: one entry per record, `"<path>: removed"` or `"<path>: updated"`.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: OUT-OF-SCOPE.md cannot be read, or a record cannot be removed or updated.
  - `recordRevised`: every record is removed or updated.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
