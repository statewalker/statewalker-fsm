The gate passed the version pull request `relPr` of `relRepo` at the head `releaseHead`. You merge it, not the lane.

1. Read the pull request. When it is already merged, skip to step 4.
2. Post `releaseRecord`, verbatim, as a comment on it, unless that comment is already there.
3. Merge it only at that head (`expectedHeadSha`: `gh pr merge <relPr> -R <relRepo> --squash --match-head-commit <releaseHead>`). When the head has moved, merge nothing and stop with an error.
4. Return `versionMergeSha` (the merge commit), `versionRecordUrl` (the comment's URL) and `event`: `versionMerged`.
