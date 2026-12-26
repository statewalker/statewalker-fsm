Read the variables `repo`, `pr`, `subject`, `gateVerdict`, `waitingReason` and `docs` with `read_data`, and `<docs>/docs/agents/issue-tracker.md` for Waiting on human lines.

Leave pull request `pr` open. Comment on the issue `subject.ref` (for a release, `subject.kind` `release`: on pull request `pr` itself) with the `gh` CLI, naming the repository: a comment whose first line starts `Waiting on human:` and says why (`waitingReason`), followed by the exact steps the human must take.

Return the variable `parked`: `{ "target": "<owner/repo#n commented on>", "commentId": "<the comment's URL or id>", "comment": "<the comment's text as posted>" }`. If the tracker refuses the comment, leave `commentId` and `comment` empty.
