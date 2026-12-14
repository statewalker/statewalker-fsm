Hand off. In the tracker JSON (path in `tracker`), on the root ticket `scope.rootTicket` (when there is none, on each named issue):

1. Checkpoint first: append a comment to `comments["<root ticket>"]` starting `Progress:` with a table issue → pull request → release built from `results`, followed by one `Waiting on human: …` line per waiting item (see `docs/agents/issue-tracker.md`, "Checkpoints").
2. A handoff note is needed only when the issues cannot hold what is left (`docs/process/handoffs.md`). When you write one, put it in `report.md` under `## Handoff note` and comment one line on the root ticket pointing to it.
3. If the Waiting on human list is not empty: label the ticket `ready-for-human` (`labels`), except a Wayfinder ticket (`"wayfinder": true`), which instead gets a comment `Waiting on human: …`.

Write `report.md` for the human, leading with what is blocked on them: first `## Waiting on human` as a numbered list (`1. <ref> (<repo>): <reason>. Steps: <steps>`), omitted when empty; then `## Issue → pull request → release` as a table; then `## Set aside` with `setAside`.

Return `waiting`: the number of Waiting on human items (0 when none).
