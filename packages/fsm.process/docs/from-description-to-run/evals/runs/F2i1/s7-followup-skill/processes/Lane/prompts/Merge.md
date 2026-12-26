You are the lane. Read your inputs with `read_data`. The gate accepted the pull request `pr` at `headSha`. First read the pull request and the issue: what an earlier visit already did is not done again.

1. Post `records` as a comment on the pull request, word for word, its `<!-- gate: ... -->` lines included.
2. Merge it with `expectedHeadSha` set to `headSha` (`gh pr merge <pr> -R <repo> --squash --match-head-commit <headSha>`). When the head has moved, do not merge: return what you found, with an empty `mergeSha`.
3. Close the issue `current`.

Return the variables:

- `mergedPr`: the pull request's URL, exactly as in `pr`;
- `recordUrl`: the full URL of the record comment;
- `mergeSha`: the merge commit as a bare hex string;
- `closed`: `true` once the tracker shows the issue closed.
