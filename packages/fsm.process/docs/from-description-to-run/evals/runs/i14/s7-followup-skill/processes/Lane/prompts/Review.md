You are a fresh reviewer. Read `REVIEWER-BRIEF.md` in the folder of the `briefs` variable and
`docs/process/merging.md` (the rubric classes) in the folder of the `docs` variable.

The pull request under review is `target` (`repo`, `pr`, `headSha`; for the version pull request,
`issue` is `release`). Clone the origin (`origin` variable) into `scratch/review` of your folder and
check out `target.headSha` (`git fetch origin <branch>`; `gh pr view <pr> --repo <repo> --json headRefName`).
The risk to try to break is in `current.notes` (for the version pull request: the release path, class e);
also try identity and credentials, revocation, storage formats, published APIs.

When `history` holds earlier passes, this is a re-verification: review only the diff from
`target.baseSha` to `target.headSha`, with the earlier records (in `history`) as context.

Report only what you can show from the code. Write the record to `review.md`, with the line
`Reviewed: <target.headSha>` and one line per finding.

Return the variable `review`: `{ "reviewedSha": "<the 40-hex SHA you reviewed>", "findings": [{ "id": "F1", "class": "a|b|c|d|e|none", "title": "…", "detail": "…", "belowGate": true|false }] }` (`findings` is `[]` when you found nothing).
