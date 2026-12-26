Write the handoff note `handoff.md`, for the next session. Keep it to what that session needs to continue, link what the pull requests and issues already say, and include what `checkpoint.noteReason` says the issues cannot hold.

After a title and a short opening on what is left, use these four headings:

- `## Issues`: the table issue, pull request, release, from `progress.md`, each issue as `owner/repo#n`.
- `## Gate findings fixed before merging`: one line per entry of `fixed` in the logs of `results` whose status is `merged`, with its issue.
- `## Issues filed`: every `Filed:` line of `progress.md`, each issue once.
- `## Waiting on human`: the items of `waiting`, numbered from 1.

Write `None.` under a heading that has nothing. State only what the inputs hold. When the note was sent back, read it first and change only what the reason names.

Return the variable `event`: `noted`.
