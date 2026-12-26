Merge the version pull request `current.version.pullRequest` of `current.repository`: the gate has cleared it.

Read `version-gate.json`: its `headSha` is the commit the gate cleared, `records` the record rows, `gateLine` the gate line. Then, in this order:

1. Post the record on the pull request (`gh pr comment <n> -R <owner/repo> --body …`): each `record` row, then the `gateLine`. Skip this when it is already posted.
2. Merge it, only at that head commit: `gh pr merge <n> -R <owner/repo> --squash --match-head-commit <headSha>`. When the head has moved, do not merge: leave the pull request open and return empty hashes.

Return:

- `versionHead`: the full 40-character hash of the head commit merged.
- `versionCommit`: the full hash of the merge commit on `main` (`gh pr view <n> -R <owner/repo> --json mergeCommit`).
- `versionRecordPosted`: `true` once the record is on the pull request.

Do not wait for the publish job: the next step does.
