Read `itemNamed`, `trackerConfig`, `trackerConfigPath`, `requestKind`.

Find the item in the tracker, resolving a bare number as `trackerConfig.numberResolution` says. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. A named PR is taken whoever wrote it, but only when `trackerConfig.prsCovered` is true. Change nothing.

Return:

- `itemRef`: its reference in the tracker, e.g. `#42`.
- `itemType`: `issue` or `pr`.
- `maintainerMessage`: with `prNotCovered`, that PRs are not covered in this repo and nothing was changed; with `actionFailed`, see below.
- `event`, one of:
  - `actionFailed`: the tracker query failed or found no such item.
  - `prNotCovered`: it is a PR and `trackerConfig.prsCovered` is false.
  - `itemToAssess`: it is found and `requestKind` is `look-at-item`.
  - `itemToMove`: it is found and `requestKind` is `move-item`.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done, that is nothing: no change was made.
