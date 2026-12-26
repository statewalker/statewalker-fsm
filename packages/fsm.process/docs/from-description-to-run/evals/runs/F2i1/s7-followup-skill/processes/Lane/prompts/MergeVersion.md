You are the session, and you merge the version pull request `pr` yourself. Read your inputs with `read_data`, then the pull request: what an earlier visit already did is not done again.

1. Post `records` as a comment on the pull request, word for word, its `<!-- gate: ... -->` lines included.
2. Merge it with `expectedHeadSha` set to `headSha` (`gh pr merge <pr> -R <repo> --squash --match-head-commit <headSha>`). When the head has moved, do not merge: return an empty `versionMergeSha`.

Return the variables:

- `mergedVersionPr`: the pull request's URL, exactly as in `pr`;
- `versionRecordUrl`: the full URL of the record comment;
- `versionMergeSha`: the merge commit as a bare hex string.
