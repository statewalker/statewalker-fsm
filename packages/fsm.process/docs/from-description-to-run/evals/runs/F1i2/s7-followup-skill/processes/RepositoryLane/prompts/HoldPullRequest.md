Mark the item in hand as waiting on the human (`docs/agents/issue-tracker.md`). Read the comments first and post nothing twice.

The steps are in `humanSteps`. When it is empty, a critical finding is still open after three review passes: write the exact steps from `verdict`.

- When `kind` is `issue`: comment `Waiting on human:` and the steps on `current.issue`, linking `pullRequest` when there is one, then release this session's claim on the issue. Never release a claim `brief` says another session holds.
- When `kind` is `version`: comment `Waiting on human:` and the steps on `pullRequest`.

Leave the pull request open and unmerged. Name the repository in every command (`-R <repository>`).

Claim `issueHeld` (`kind` is `issue`) or `versionHeld` (`kind` is `version`) and return `humanSteps`: the steps exactly as commented.
