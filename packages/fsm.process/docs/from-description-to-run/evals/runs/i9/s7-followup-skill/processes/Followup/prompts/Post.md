Post the checkpoint with `<workspace>/bin/tracker` (run it without arguments for help):

1. Comment `progress.md` on the root ticket (`rootTicket`), unless it is `none`.
2. Comment `Waiting on human: <steps>` on every item of `waiting` (the issue, or the version PR through
   `tracker comment <owner/repo>#<pr>`), unless the same comment is already there.
3. When `noteNeeded` is true: commit `handoff.md` under `handoffs/` in the session's root pull request and comment
   one line on the root ticket linking it.
4. `labelAction` `label`: add the label `ready-for-human` to the root ticket; `comment`: comment
   `Waiting on human: …` (the numbered list) on it instead; `none`: nothing.

Return the variable `posted`: a JSON array with one string per operation done, in this form:
`comment <ref> Progress`, `comment <ref> Waiting on human`, `comment <ref> note`, `label <ref> ready-for-human`.
Write `posted.md` with the same lines.
