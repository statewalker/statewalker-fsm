The issue `current` cannot be merged by this session. Leave its pull request (`pr`, or the one you find open) open, and comment on the issue
`current.ref`:

```text
Waiting on human: <what waits, in one sentence>
1. <the first exact step the human must take: the command, the page or the decision>
2. <…>
```

`holdWhy` says why; when it is empty, how the last step ended does (above). Look at the pull request and the issue
before writing the steps: when the merge did happen, say so and name what is left. Return `heldIssue` (`current.ref`), `holdComment` (the comment as posted),
`holdUrl` (its URL) and `openPr`: the URL of the pull request open on the branch `branchNow` in `repo`, or `none`. Look it up on the repository
(`gh pr list -R <repo> --head <branch> --state open`): the lane may have opened one before it stopped, even when `pr` is empty.
