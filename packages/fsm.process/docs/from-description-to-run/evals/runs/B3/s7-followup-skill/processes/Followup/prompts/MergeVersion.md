The gate cleared the version pull request `releasing.pr` of `releasing.repo`. Merge it, as `docs/process/merging.md` (under the folder `docs`) says:

1. Read the pull request. When it is already merged, or the record is already on it, do not do that part again: report what it holds.
2. Post `versionRecord` as a comment on it, word for word.
3. Merge it so that the merge happens only at the head commit `versionHead` (`gh pr merge --squash --match-head-commit <versionHead>`, which is `expectedHeadSha`).

When the host refuses the merge, do not work around it: return `event` `versionRefused` with the host's reason and what the human must do in `blocker`. Name the repository in every `gh` command (`-R <repo>`).

Else return `event` `versionMerged` and `versionMerge`: `repo` and `pr` as given, the 40-character `mergeSha`, the comment's `recordUrl`, `blocker` empty.
