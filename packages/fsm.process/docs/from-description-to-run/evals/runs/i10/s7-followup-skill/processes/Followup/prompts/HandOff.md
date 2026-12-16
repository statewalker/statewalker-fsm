Hand off the follow-up session. The lanes' results are in `laneResults` (per repository: `merged` issue → pull request, `release`, `waiting` lines, `fixed` gate findings, `filed` issues, `remaining` issues not started), the set-aside issues in `setAsideList`; `collectProblem` is set when the issues could not be collected, and `branchAnswer` is `declined` when the human gave no new branch for a blocked lane.

The Waiting on human list is every `waiting` line, every `remaining` issue (not started: it needs a new branch and another run), and `collectProblem` when set. Number it.

1. When `rootTicket` is not empty, checkpoint it first: post one comment with `sh <tracker>/tracker.sh comment <rootTicket> <text>` whose text starts with `Progress:`, holds the table issue → pull request → release, and one `Waiting on human: …` line per item of the list (`docs/agents/issue-tracker.md`, "Checkpoints").
2. Write a handoff note `handoff.md` only when the issues cannot hold what is left (`docs/process/handoffs.md`, "When to write a note"): work no issue records, such as issues not started because their lane's branch is blocked. It holds a table of issue → pull request → release, the gate findings fixed before merging, every issue filed along the way, and the numbered Waiting on human list. Keep it to what the next session needs. When you write it and there is a root ticket, comment one line on the root ticket linking it.
3. When the list is not empty and there is a root ticket: label it `ready-for-human` (`tracker.sh label <ref> ready-for-human`); a Wayfinder ticket (label `wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead.
4. Write `report.md`, the report to the human. When the list is not empty it opens with `## Blocked on you` and the numbered list; then `## Issues` (the table, set-aside issues with their reasons), `## Gate findings fixed`, `## Issues filed`.

Write `posted.md` recording, one `## Comment on <ref>` or `## Label on <ref>` section each, exactly what you posted (the comment's text, the label); with no root ticket write `No root ticket: nothing posted.`

Return the variable `noteWritten`: `true` when you wrote `handoff.md`, else `false`. If the tracker command does not exist, write nothing.
