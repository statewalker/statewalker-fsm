You hand off a follow-up session. Read `docs/agents/issue-tracker.md` ("Checkpoints") and
`docs/process/handoffs.md` ("When to write a note") in the hub checkout (the `hub` variable). Use
`gh` for the tracker.

Your inputs: `rootTicket` (`""` when the human named a list, not a ticket), `wayfinder`, `table`
(one row per issue and per release), `waitingList` (the numbered Waiting on human list),
`fixedFindings`, `filedIssues`, `setAside`.

1. When there is a root ticket, checkpoint it first: one comment starting `Progress:` holding the
   table (issue → pull request → status → release) and one `Waiting on human: …` line per item of
   `waitingList`.
2. Write a handoff note only when the issues cannot hold what is left (as `handoffs.md` says): in
   the hub's `handoffs/` folder, holding the table, the gate findings fixed before merging, every
   issue filed along the way, the set-aside issues and the numbered Waiting on human list; keep it
   to what the next session needs and link what the pull requests and issues already say. Commit it
   on the session branch (`branch`) of the hub checkout, push it to its `origin`, and open the
   session's root pull request in `acme/hub` with `gh pr create` (or add it to the one open). Then
   comment one line on the root ticket linking the note.
3. When `waitingList` is not empty and there is a root ticket: label it `ready-for-human`
   (`gh issue edit … --add-label ready-for-human`); a Wayfinder ticket (`wayfinder` true) takes no
   label: comment `Waiting on human: …` on it instead.
4. Write `report.md` for the human. Its first line is exactly `Blocked on you:` followed by the
   count when `waitingList` is not empty, else exactly `Nothing is blocked on you.`; then the
   numbered list, then the table.

When done, `report.md` exists, and return the variable `handoff`:
`{ "progress": "posted" or "none", "note": "handoffs/<file>.md" or "", "rootPr": <number> or "", "labelled": true/false, "wayfinderComment": true/false }`.
