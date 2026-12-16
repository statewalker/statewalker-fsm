The gate approved pull request `current.pr` for issue `current.ref`. With the command lines in `bin`:

1. Post the gate record on the pull request: the table of findings with each record row of `fixedFindings`, and each `gateLine` as written.
2. Merge it with `expectedHeadSha` set to `current.headSha` (`host merge <pr> --expected-head-sha <sha>`).
3. Close the issue `current.ref`.

Write `posted.md`: the record you posted, verbatim, the merge, and a line `Closed <ref>.`. Return `mergedRef` (the issue, `owner/repo#n`) and `mergeSha` (the merge commit, a bare 40-character hex string).
