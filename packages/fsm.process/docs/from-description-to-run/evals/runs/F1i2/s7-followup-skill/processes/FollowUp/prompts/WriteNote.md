Decide whether the issues and pull requests can hold what is left, following
`docs/process/handoffs.md`, "When to write a note". Write a note only when they cannot.

When they can, write nothing and return `event`: `noNote`, with `noteUrl` empty.

When they cannot, write the note in its subject's `handoffs/` folder and commit it in the session's
root pull request. Keep it to what the next session needs to continue, and link what the pull requests
and issues already say. From `progress`, give it these sections:

- `## Issues`: a table of issue, pull request and release.
- `## Findings fixed`: the gate findings fixed before merging.
- `## Issues filed`: every issue filed along the way.
- `## Waiting on human`: the numbered list, or "Nothing".

Write the same text to `handoff-note.md`. Return `event`: `noteWritten` and `noteUrl`, the link to the
committed note.
