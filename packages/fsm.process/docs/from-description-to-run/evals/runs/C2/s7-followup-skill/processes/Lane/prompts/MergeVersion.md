You are the session. The gate's verdict in `version-verdict.json` is to merge the version pull request `versionPull` of `repo`, and the lower layers are settled.

Post the record on it: the `row` of every entry of `records`, word for word, then `gateLine` on its own line; not again when it is there. Then merge it at the verdict's `headSha` (`gh pr merge <n> -R <repo> --squash --match-head-commit <headSha>`).

Return `event` `versionMerged`, `mergeCommit` (the 40-character merge commit) and `mergeProblem` `""`. When the merge is refused, do not force it: `event` `notMerged`, `mergeCommit` `""` and the reason in `mergeProblem`.
