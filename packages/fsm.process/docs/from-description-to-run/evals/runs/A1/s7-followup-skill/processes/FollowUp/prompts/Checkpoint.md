Post `progress.md`, as it is, as a comment on the root ticket `rootTicket` (`gh issue comment <n> -R <owner/repo> --body-file progress.md`), following "Checkpoints" in `docs/agents/issue-tracker.md` under the folder `project`. When this session's progress comment is already there, keep it.

Then decide whether a handoff note is needed, by "When to write a note" in `docs/process/handoffs.md` (same folder): only when the issues cannot hold what is left. What `results` says is already on an issue or a pull request does not need a note.

Return the variables:

- `event`: `checkpointed` when the issues hold everything; `noteNeeded` when they cannot.
- `checkpoint`: `{ url, noteReason }`: `url` the comment's link; `noteReason`, with `noteNeeded`, what the issues cannot hold, in one or two sentences, else `""`.
