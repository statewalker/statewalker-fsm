Post `progress.md`, exactly as it is, as one comment on `rootTicket` (`gh issue comment <n> -R <owner/repo> --body-file …`). `docs/agents/issue-tracker.md` under `projectRoot`, section "Checkpoints", says what a checkpoint is.

When this step is asked again, the comment may already be there: read the ticket's comments first and post nothing that is already posted.

Return the variable `progressUrl`: the comment's URL. When the ticket cannot be reached, return nothing.
