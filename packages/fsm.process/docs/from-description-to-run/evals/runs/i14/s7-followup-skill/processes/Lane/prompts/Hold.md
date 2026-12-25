You are the lane. The pull request must wait on a human; `hold.kind` says why. Read
`docs/agents/issue-tracker.md` (folder in `docs`). Leave the pull request open and post one comment whose
first line starts `Waiting on human:` and says exactly what the human must do:

- `gate`: on the issue `current.ref` (for the version pull request, on that pull request), naming the
  pull request `target` and `hold.reason` (the open findings are in `hold.findings`);
- `firstPublish`: on the version pull request `hold.pr`, the line `Waiting on human: first publish of <package>`
  for every package of `hold.packages`, with the repository's own first-publish steps (its `PUBLISHING.md`;
  `notes.release.firstPublish`);
- `trust`: on the version pull request `hold.pr` (already merged), the `npm trust github …` command for every
  package of `hold.packages` and the words "re-run the failed publish job". No code change is needed.

Return the variables:
- `held`: `{ "where": "<owner/repo#n you commented on>", "comment": "<the comment as posted>", "prOpen": true|false }`;
- `waitingLine`: the comment's first line, starting `Waiting on human:`.
