The gate cleared the version pull request `pr` at `headNow`. Post `record`, unchanged, as a comment on it, then merge it with
the expected head `headNow`.

Return `event` `merged`, `mergeCommit` (a bare 40-character hex string) and `recordUrl` (the comment's URL). When the merge is refused, do not
force it: return `event` `notMerged` and `refusal`, the reason.
