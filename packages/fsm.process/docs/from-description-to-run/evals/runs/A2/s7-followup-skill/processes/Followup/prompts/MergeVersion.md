Merge the version pull request in `release` (`pullRequest`, as `owner/repo#n`). It has passed the gate at `headSha`.

1. Read it (`gh pr view <n> -R <owner/repo>`). When it is already merged, or its record is already posted, do not do
   that part again: read what is there.
2. Post `release.record` word for word as a comment (`gh pr comment <n> -R <owner/repo> --body-file <file>`).
3. Merge it only at the head the gate saw:
   `gh pr merge <n> -R <owner/repo> --squash --match-head-commit <release.headSha>`.

Do not wait for the publish job: the next step does. Return `event` `versionMerged` and `versionMerge`: `pullRequest` and
`headSha` as in `release`, `recordUrl` (the comment) and `commit` (the merge commit). When the merge is refused (the head
moved, a check failed), return `event` `needsHuman` and `humanReason`: what the human must do.
