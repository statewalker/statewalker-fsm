The gate passed pull request `pr` of `repo` at the head `gateHead`.

1. Read the pull request. When it is already merged, skip to step 4.
2. Post `gateRecord`, verbatim, as a comment on it, unless that comment is already there.
3. Merge it only at that head (`expectedHeadSha`: `gh pr merge <pr> -R <repo> --squash --match-head-commit <gateHead>`). When the head has moved, merge nothing and stop with an error.
4. Close `issue` when the merge did not close it.

Return `mergeSha` (the merge commit on main), `recordUrl` (the comment's URL), `issueClosed` as the tracker shows it, and `event`: `merged`.
