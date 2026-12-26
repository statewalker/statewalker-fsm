Read `item.md` (when there), `itemRef`, `labelMapping`, `trackerConfig`, `stateRoles` (when there), `categoryRoles` (when there), `itemType`, `itemTitle` (when there), `itemWasClosed` (when there), `doneSoFar`.

If `item.md` and `stateRoles` are already there, the item was assessed in this request: return the values as they are and leave the file. Otherwise: read the whole item from the tracker: body, comments, labels, author, dates and, for a PR, the diff. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. Translate between canonical role names and the tracker's label strings with `labelMapping`. Change nothing.

Return:

- `item.md`: the item in full, as read; mark each comment with its author and date, and say whether the item is open or closed.
- `itemType`: `issue` or `pr`; `itemTitle`: its title; `itemWasClosed`: true when it is closed.
- `stateRoles`, `categoryRoles`: the canonical roles its labels stand for, as lists of names (`[]` when none).
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: the item cannot be read in full.
  - `rolesConflict`: it carries more than one state role.
  - `itemRead`: it carries one state role or none.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
