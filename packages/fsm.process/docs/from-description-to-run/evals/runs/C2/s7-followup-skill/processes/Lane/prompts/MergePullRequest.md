You are the lane of `repo`. The gate's verdict in `verdict.json` is to merge `pullRequest`.

1. Post the record on the pull request as `docs/process/merging.md` shapes it: the `row` of every entry of `records`, word for word, then `gateLine` on a line of its own. When the record is already there, do not post it again.
2. Merge the pull request with `expectedHeadSha` set to the verdict's `headSha` (`gh pr merge <n> -R <repo> --squash --match-head-commit <headSha>`).
3. Close the issue `issueRef` if the merge did not.

Return `event` `merged` with `recordUrl`, `mergedAs` (the 40-character merge commit), `closedIssue` (the value of `issueRef`) and `refusal` `""`. When the merge is refused (the head moved, a conflict), do not force it and leave the issue open: `event` `notMerged`, the reason in `refusal`, the other two empty.
