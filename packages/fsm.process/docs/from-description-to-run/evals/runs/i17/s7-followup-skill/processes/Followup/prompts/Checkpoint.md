Read the variables `ticket`, `waitingList` and `noteNeeded` with `read_data`, and the files `progress.md` and (when `noteNeeded`) `handoff.md`.

On the root ticket `ticket` (always pass `-R <owner/repo>` to `gh`):
1. post `progress.md` as a comment (`gh issue comment <n> -R <owner/repo> --body-file progress.md`);
2. when `noteNeeded`, comment one line naming the hand-off note `handoff.md`;
3. when `waitingList` is not empty: if the ticket is a Wayfinder ticket (its `wayfinder` label), comment `Waiting on human: …` with the items instead of a label; otherwise add the label `ready-for-human`. When `waitingList` is empty, add no label.

Return the variable `checkpoint`: `{ "progressComment": "<comment id or URL>", "noteComment": "<id or empty>", "labelled": true|false, "wayfinder": true|false, "waitingComment": "<id or empty>" }`, as the ticket shows it after your steps. If you are sent back to re-read, read the ticket and correct the record only; post nothing twice.
