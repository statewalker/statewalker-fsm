Merge the version pull request.

Read with `read_data`: `repository`, `pullRequest`, `headSha`, `gateRecord`, `mergingDoc`, `processReadmeDoc`.

Post the gate record (`gateRecord`, as `mergingDoc` defines it) on the pull request, then merge it with `expectedHeadSha` = `headSha`. A step already done is not repeated.

Outputs:
- `versionRecordPosted` = true once the record is posted
- `versionMergedHead` = the `expectedHeadSha` the merge was made with
- `versionMergeCommit` = the merge commit
- `event` = `versionMerged`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the version pull request is merged with its record posted.
