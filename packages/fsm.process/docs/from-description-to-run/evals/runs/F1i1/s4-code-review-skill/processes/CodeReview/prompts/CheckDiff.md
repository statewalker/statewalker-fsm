Pin the fixed point of a code review, in the git repository at `repoDir`. You work in another
folder: name the repository in every command (`git -C <repoDir> …`). Change nothing in it. Pass
`ref` to git as one quoted argument, never as shell text.

1. `git -C <repoDir> rev-parse --verify '<ref>^{commit}'`. When it fails, return `event` `badRef`,
   `resolvedSha` `""`, `changedFiles` `[]` and `commits` `""`.
2. `git -C <repoDir> diff --name-only '<ref>...HEAD'` (three dots: against the merge-base). When it
   lists nothing, return `event` `emptyDiff`.
3. `git -C <repoDir> log '<ref>..HEAD' --oneline`.

Return the variables: `event` (`ready`, `badRef` or `emptyDiff`), `resolvedSha` (the bare full
commit SHA from step 1), `changedFiles` (the paths from step 2, one per item) and `commits` (the
output of step 3, verbatim).

When `repoDir` is not a git repository, return nothing: the review cannot start.
