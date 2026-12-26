Read `itemRef`, `trackerConfig`, `itemWasClosed`, `doneSoFar`.

Close `itemRef`; if it is closed already, leave it so. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. Post no comment: it is there already.

Return:

- `itemClosed`: true when the tracker shows the item closed.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: it cannot be closed.
  - `itemClosed`: it is closed.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
