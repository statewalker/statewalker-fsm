The gate decided to merge `handback.pullRequest` at `handback.headSha`. Name the repository with `-R <repo>` in every `gh` command, and read the pull request first:
do not repeat what is already done.

1. Post `record.md` word for word as a comment on the pull request (`gh pr comment <n> -R <repo> --body-file record.md`).
2. Merge only at that head: `gh pr merge <n> -R <repo> --squash --match-head-commit <handback.headSha>`.
3. Close the issue in `item` when the merge did not (`gh issue close <n> -R <repo>`), and check that it is closed.

Do not start the next issue. Return `event` `merged` and `merge`: `ref` (the item's), `recordUrl` (the comment), `headSha` (the head merged), `commit` (the merge
commit), `issueClosed`. When the merge is refused (the head moved, a check failed), do not work around it: return `event` `needsHuman` with
`humanReason`.
