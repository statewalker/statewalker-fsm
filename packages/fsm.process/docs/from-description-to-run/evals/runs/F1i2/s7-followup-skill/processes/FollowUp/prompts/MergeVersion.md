Merge the version pull request `current.pullRequest` of `current.repository`, only at the head the gate
reviewed (`expectedHeadSha` = `current.headSha`). Name the repository in every command (`-R`).

If the pull request is already merged at that head, do not merge again: report its merge commit.

Return:

- `event`: `merged`, or `mergeRefused` when the git host refuses (the head moved, a required check, a
  conflict). Do not push, rebase or force anything to get past a refusal.
- `commit`: the merge commit's full 40-character SHA; `""` when refused.
- `mergeAnswer`: the git host's answer in one sentence.
