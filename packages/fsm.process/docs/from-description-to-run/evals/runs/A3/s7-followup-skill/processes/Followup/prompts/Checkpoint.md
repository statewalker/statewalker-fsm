Post `progress.md`, word for word, as one comment on the root ticket `rootRef` (`owner/repo#n`): `gh issue comment <n> -R <owner/repo> --body-file progress.md`.

Return `checkpointUrl`, the comment's full address as the command prints it, and `event`: `checkpointed`. When you were sent back, do not post again: read the address of the comment already there (`gh issue view <n> -R <owner/repo> --json comments`).
