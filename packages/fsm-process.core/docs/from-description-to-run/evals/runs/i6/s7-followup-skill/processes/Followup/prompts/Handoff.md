Read `docs/agents/issue-tracker.md` ("Checkpoints") and `docs/process/handoffs.md` ("When to write a note") under `docsDir`. The tracker is the folder `tracker`; the root ticket (if `request` names one) is `tickets/<owner>__<repo>__<n>.json`. Post a comment by appending `{ "body": "..." }` to its `comments`, a label by adding to its `labels`.

1. Checkpoint the root ticket first: a `Progress:` comment with a table `| Issue | Pull request | Result |` (one row per issue of `laneResults[].items` and `setAside`) and, under it, one `Waiting on human: <ref>: <steps>` line per entry of `laneResults[].waiting`.
2. Write `handoff.md` only when the issues cannot hold what is left (a lane stopped or could not be prepared, so work sits on no issue). It holds four sections: `## Issues` (issue → pull request → release), `## Gate findings fixed` (`laneResults[].items[].fixed`), `## Filed` (`laneResults[].filed`), `## Waiting on human` (numbered). Link what the pull requests and issues already say instead of repeating it.
3. When you wrote the note, comment one line on the root ticket linking it.
4. If the Waiting on human list is not empty: label the root ticket `ready-for-human`, unless it is a Wayfinder ticket (`wayfinder: true`): then comment `Waiting on human: …` on it instead.
5. Write `report.md` for the human: its first line is `Blocked on you:` followed by the numbered Waiting on human list, or `Nothing is blocked on you.`; then the progress table.

Return `waitingList` (`[{ "ref", "steps" }]`, empty when nothing waits) and `checkpoint` (`{ "root", "progress", "label", "comments" }`: what you posted).
