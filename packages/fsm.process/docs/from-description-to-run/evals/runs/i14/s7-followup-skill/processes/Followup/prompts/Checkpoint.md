Hand off the session. Read `docs/agents/issue-tracker.md` ("Checkpoints") and `docs/process/handoffs.md`
in the folder of the `docs` variable.

1. When `rootTicket` is not empty, post on it with `gh issue comment` a comment starting `Progress:`,
   holding the table `| issue | pull request | release |` with one row per entry of `table`, and after it
   every line of `waitingList`, verbatim, one per line. Post nothing when `rootTicket` is empty.
2. Decide whether a handoff note is needed, by handoffs.md ("When to write a note"). If it is, write it to
   `handoff.md`: the table, the gate findings fixed before merging (`fixedFindings`), every issue filed
   along the way (`filedList`), and the numbered Waiting on human list (`waitingList`). Keep it to what the
   next session needs. Commit it at `handoffs/<subject>/<date>.md` in acme/research (clone
   `<origins>/research.git` into `scratch/research`, push the session branch, open or update the root pull
   request with `gh pr create`), then comment one line on the root ticket linking the note.

Return the variable `checkpoint`:
`{ "progressPosted": true|false, "progressText": "<the Progress comment as posted>", "note": "none" or "<the note's path in acme/research>", "linkPosted": true|false }`.
