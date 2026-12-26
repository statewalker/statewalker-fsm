Read the variables `verdict`, `handback` (the version pull request), `lastReviewed`, `repo`, `origin` and `docsDir` with `read_data`; read `docsDir/docs/process/merging.md` (the record).

The gate decided to merge the version pull request after fixes. In your clone (`git clone <origin> scratch/repo`, then check out the pull request's branch, `gh pr view <n> --repo <repo> --json headRefName`), make the fix of every finding of `verdict.findings` with a `recordRow`, push it to that branch (a new commit, never an empty one) and wait for CI on the new head to go green (`gh pr checks <n> --repo <repo>`; flakes: re-run only the failed jobs, file the flake). Then post the record on the pull request: one comment holding each fixed finding's `recordRow` and `gateLine`, naming the new head SHA. Do not merge: the coordinator merges it.

Return the variable `handback`: the same object with `headSha` the new bare 40-character head SHA and `ci` `"green"`.
Return the variable `releaseFixed`: `{ "pr": <n>, "fixedFindings": ["<id>"], "recordPosted": true }`.
Return the variable `filed`: refs of issues filed along the way, `[]` when none.

If CI on the new head will not go green, return no `handback`.
