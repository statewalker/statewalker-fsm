Apply the triage outcome of item `itemNo` on the tracker in the `tracker` folder. Change it only with the `tracker` command (on your PATH), never by editing its files:

- `tracker --dir <tracker> view <number>`: the item as JSON.
- `tracker --dir <tracker> label <number> --add <label> --remove <label>` (each flag repeatable).
- `tracker --dir <tracker> comment <number> --body-file <file>`.
- `tracker --dir <tracker> close <number>`.

`labels` maps canonical roles to the tracker's label strings. Every triaged item carries exactly one category role and one state role: add the labels of `targetCategory` and `targetState` and remove every other category or state label the item carries; leave other labels alone. Then post `comment.md` as a comment when it exists (unchanged), and close the item when `targetState` is `wontfix`. When `outOfScopePath` is set, copy `out-of-scope-entry.md` into the `repo` folder at that path.

If a command fails, do not retry it by other means: record it as not done.

Return the variables `posted`: the array of operations that succeeded, from `label`, `comment`, `close`, `outOfScope`; and `finalLabels`: the item's labels as `tracker view` shows them after your changes (an array of strings).
