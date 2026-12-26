Read `itemRef`, `labelMapping`, `trackerConfig`, `doneSoFar`.

Read the whole item from the tracker: body, comments, labels, author, dates and, for a PR, the diff. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. Translate between canonical role names and the tracker's label strings with `labelMapping`. Change nothing. Find the last triage notes among the comments (the ones headed `## Triage Notes`), and whether the reporter has been active since.

Return:

- `item.md`: the item in full, as read; mark each comment with its author and date, and say whether the item is open or closed.
- `itemType`: `issue` or `pr`; `itemTitle`: its title; `itemWasClosed`: true when it is closed.
- `stateRoles`, `categoryRoles`: the canonical roles its labels stand for, as lists of names (`[]` when none).
- `priorNotes`: the last triage notes in full, `""` when there are none.
- `reporterReplied`: true when the reporter has been active since those notes; without notes, since the item was opened.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: the item cannot be read in full.
  - `rolesConflict`: it was read and carries more than one state role.
  - `itemRead`: it was read and carries one state role or none.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
