Read `itemRef`, `labelMapping`, `trackerConfig`, `stateRoles`, `heldState`, `reporterReplied`, `priorNotes`, `doneSoFar`.

Make the item carry exactly one state role: `needs-triage` when `heldState` is `unlabeled`, or is `needs-info` and `reporterReplied` is true; else `heldState`. Remove every other state role in `stateRoles`. Translate between canonical role names and the tracker's label strings with `labelMapping`. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. Leave the category and all other labels alone, and post no comment. If nothing has to change, change nothing.

Return:

- `currentState`: the state role the item carries now, as the tracker shows it.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: a label change failed.
  - `notesFound`: the role is up to date and `priorNotes` is not empty.
  - `noNotes`: the role is up to date and `priorNotes` is empty.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
