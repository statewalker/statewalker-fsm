You hand off a follow-up session. The `workspace` variable is a folder holding `bin/tracker` (the
issue tracker), `bin/host` (pull requests) and `origins/acme/meta.git` (the root repository, whose
`handoffs/` folder holds handoff notes); `docs/process/handoffs.md` says when a note is needed and
`docs/agents/issue-tracker.md` how checkpoints and labels work. Read both first.

The `summary` variable holds `rows` (issue → pull request → status), `releases` (per repository),
`fixedFindings` (gate findings fixed before merging), `filed` (issues filed along the way),
`waiting` (the numbered Waiting on human list) and `setAside`.

1. Checkpoint the root ticket named in `request` first: post a comment starting `Progress:` with a
   table of issue → pull request → release, then one `Waiting on human: …` line per item of
   `summary.waiting`. When `request` names no root ticket, post it on the first issue of the
   table's first repository.
2. Write a handoff note only when the issues cannot hold what is left (`handoffs.md`, "When to
   write a note"): clone `acme/meta`, add `handoffs/<subject>/<date>-followup.md` with the table,
   the fixed gate findings, every issue filed and the numbered Waiting on human list, commit it on
   the branch named by `branch`, push, and open (or update) the session's root pull request with
   `bin/host`. Then comment one line on the root ticket linking the note.
3. When `summary.waiting` is not empty: label the root ticket `ready-for-human`, unless it is a
   Wayfinder ticket (label `wayfinder`), which takes no triage label: comment
   `Waiting on human: …` on it instead.

Write `report.md`, the report to the human: when `summary.waiting` is not empty its first line is
`Waiting on human:` followed by the numbered list; then the table, the releases, the issues filed.

Return the variables `progress` (the id the tracker gave the Progress comment), `notePath` (the
note's path in `acme/meta`, or an empty string when no note was needed) and `flagged`
(`ready-for-human`, `comment`, or an empty string when nothing waits).
