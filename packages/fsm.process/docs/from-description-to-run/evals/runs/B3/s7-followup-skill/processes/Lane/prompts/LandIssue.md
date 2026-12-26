The gate cleared `issuePr` of `repo` for `current`. Land it, as `docs/process/merging.md` (under the folder `docs`) says:

1. Read the pull request and the issue. When a part is already done (the record posted, the merge, the issue closed), do not do it again: report what they hold.
2. Post `gateRecord` as a comment on the pull request, word for word.
3. Merge it so that the merge happens only at the head commit `issueHead` (`gh pr merge --squash --match-head-commit <issueHead>`, which is `expectedHeadSha`).
4. Close the issue when the merge did not.

When the host refuses the merge, do not work around it and close nothing: return `event` `mergeRefused` with the host's reason and what the human must do in `blocker`. Name the repository in every `gh` command (`-R <repo>`).

Else return `event` `merged` and `landing`: `ticket` (`current.ref`) and `pr` as given, the 40-character `mergeSha`, the comment's `recordUrl`, `closed` true, `blocker` empty.
