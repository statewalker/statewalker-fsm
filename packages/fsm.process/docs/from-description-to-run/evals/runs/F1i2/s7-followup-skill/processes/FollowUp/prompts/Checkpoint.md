When `rootTicket` is empty, post nothing and return `event`: `checkpointed`.

Otherwise checkpoint the root ticket `rootTicket`, as `docs/agents/issue-tracker.md` says under
"Checkpoints". Post one `Progress:` comment with the table of `progress.table` (issue, pull request,
release), followed by one `Waiting on human:` line per entry of `progress.waitingOnHuman`, copied as
written. Return the comment's link as `checkpointLink`, and `event`: `checkpointed`.
