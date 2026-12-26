Checkpoint `rootTicket` as the section "Checkpoints" of `docs/agents/issue-tracker.md` says: one comment starting with `Progress:`, holding the table of `summary.md` (issue, pull request, state, release), and one `Waiting on human:` line for each item of its section "Waiting on human", steps included. When such a comment from this session is already there, post no second one. When `rootTicket` is empty, post nothing and return an empty `progressUrl`.

Then decide whether a handoff note is needed (`docs/process/handoffs.md`, "When to write a note"): only when the issues and pull requests cannot hold what the next session needs. Then `event` is `noteNeeded` and `leftOver` says what they cannot hold; else `event` is `checkpointed` and `leftOver` is empty.

Return `event`, `progressUrl` (the comment's URL) and `leftOver`. Set no label: a later step does.
