Work in the repository `repo`, with `point` as the fixed point. Only read it: change nothing there.

1. Resolve it: `git -C "<repo>" rev-parse --verify "<point>^{commit}"`. When git refuses it (or refuses
   `repo` itself), stop: return `event` `noFixedPoint` and `problem`, the message git printed.
2. List the files the diff changes: `git -C "<repo>" diff --name-only "<point>...HEAD"`, with three
   dots, so that the comparison is against the merge-base. When git finds no merge-base, that too is
   `noFixedPoint`, with its message in `problem`.
3. List the commits: `git -C "<repo>" log "<point>..HEAD" --oneline`, with two dots.

Return:

- `event`: `pinned`; or `emptyDiff` when step 2 prints nothing.
- `commit`: the full SHA step 1 printed, a bare hexadecimal string.
- `changedFiles`: the files of step 2, a list of strings (an empty list for `emptyDiff`).
- `commits`: the lines of step 3 as git printed them, a list of strings.

Changes not committed are not part of this diff: do not add them.
