The gate cleared pull request `handback.pr` of `repo` for the issue `issue`. In this order, each only when it is not done yet:

1. Post `gate.record`, exactly as it is, as a comment on the pull request (`gh pr comment <pr> -R <repo> --body-file …`).
2. Merge at the gated commit only: `gh pr merge <pr> -R <repo> --squash --match-head-commit <gate.sha>`.
3. Close the issue with a comment naming the pull request (`gh issue close <number> -R <repo> --comment "…"`).

When the merge is refused, change nothing more: comment `Waiting on human: …` with the steps on the issue, and return `refused`.

Return the variables:

- `event`: `landed`, or `refused`.
- `landing`: `{ ref, recordUrl, mergeSha, closed, problem }`: `ref` the issue as `owner/repo#n`; `recordUrl` the record comment's link; `mergeSha` the 40-character merge commit (`gh pr view <pr> -R <repo> --json mergeCommit`), or `""`; `closed` whether the issue is closed; `problem`, with `refused`, why and exactly what the human must do, else `""`.
