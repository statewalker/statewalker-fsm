Post the gate record, wait for the merge turn, merge, close the issue.

Read with `read_data`: `repository`, `currentIssue`, `pullRequest`, `headSha`, `gateRecord`, `issueTrackerDoc`, `mergingDoc`, `lowerRepositories`. Read the file `merge-turn.txt`.

1. Post the gate record on the pull request: the record rows and `<!-- gate: ... -->` lines of `gateRecord`, as `mergingDoc` defines the record.
2. Lower layers merge first. For each lower-layer lane listed in `merge-turn.txt`, read its two paths with `read_data` (`shared`). While one has a merge marker holding `ready` and no result file, sleep a minute and look again. A path that does not exist means not ready and not ended. With none listed, go straight on.
3. Merge with `expectedHeadSha` = `headSha`. Never merge without it, and never another head.
4. Close the issue as `issueTrackerDoc` says.

A step already done (record posted, pull request merged, issue closed) is not repeated.

Outputs:
- `recordPosted` = true once the record is on the pull request
- `mergedHeadSha` = the `expectedHeadSha` the merge was made with
- `issueClosed` = true once the issue is closed
- `event` = `mergedAndClosed`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the record is posted, the pull request merged and the issue closed.
