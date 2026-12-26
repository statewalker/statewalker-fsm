The gate cleared the pull request `pr` of `current` at `head`. In this order:

1. post `record`, unchanged, as a comment on the pull request;
2. merge it with the expected head `head` (`expectedHeadSha`), so that nothing unreviewed lands;
3. close the issue `current.ref`.

Return `event` `merged`, `landed` (`current.ref`), `mergeCommit` (a bare 40-character hex string), `recordUrl` (the comment's URL)
and `issueClosed` (true once the tracker shows it closed). When the merge is refused (the head moved, a conflict, a protection
rule), do not force it: leave the pull request open and return `event` `notMerged`, `landed` and `refusal`, the reason.
