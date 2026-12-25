You are the lane; the gate decided Waiting on human for this pull request (`holdReason` says why). The pull request stays open and blocks the branch: the lane stops for this repository.

1. Comment on the issue `current` (for `kind` `version`: on the version pull request) a line starting `Waiting on human:` with the exact steps the human must take, from `verdict.md` (the open findings, what to decide, which pull request).
2. File each finding under `## Out of scope` in `verdict.md` as a new issue in the repository's tracker (`gh issue create`), after a duplicate check; one already filed is not filed again.

Return the variable `held`: `{ "ref": "<current.ref, or <repo> release for kind version>", "pr": "#<n>", "steps": "<the comment's text>", "filed": ["owner/repo#n", …] }`.
