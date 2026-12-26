Read `itemRef`, `labelMapping`, `trackerConfig`, `settledState`, `category`, `stateRoles`, `categoryRoles`, `outcomeKind`, `earlierRecords`, `doneSoFar`.

In one change, put `settledState` and `category` on the item and remove every other state role and the other category role. Translate between canonical role names and the tracker's label strings with `labelMapping`. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. Leave all other labels as they are; a role already there stays.

Return:

- `finalState`, `finalCategory`: the roles the item carries now, by canonical name, as the tracker shows them.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: a label change failed.
  - `closeNeeded`: applied, and `outcomeKind` is one of the three `wontfix` kinds.
  - `earlierRecordToRevise`: applied, `settledState` is `ready-for-agent` or `ready-for-human`, and `earlierRecords` is not empty.
  - `rolesApplied`: applied, and neither of the two holds.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
