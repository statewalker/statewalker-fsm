The gate cleared pull request `pullRequest` of `repository`, which resolves `issue`. Read `gate.json`: `headSha` is the commit the gate cleared, `records` the record rows, `gateLine` the gate line. Then, in this order:

1. Post the record on the pull request (`gh pr comment <n> -R <owner/repo> --body …`): each `record` row, then the `gateLine`, word for word. Skip this when it is already posted.
2. Merge it, only at that head commit: `gh pr merge <n> -R <owner/repo> --squash --match-head-commit <headSha>`. When the head has moved, do not merge: leave it open and return empty hashes.
3. Close the issue when the merge did not: `gh issue close <n> -R <owner/repo>`.

Return:

- `mergedRef`: the issue's `ref`.
- `mergedHead`: the full 40-character hash of the head commit merged.
- `mergeCommit`: the full hash of the merge commit on `main` (`gh pr view <n> -R <owner/repo> --json mergeCommit`).
- `recordPosted`: `true` once the record is on the pull request.
- `issueClosed`: `true` once the issue shows as closed.
