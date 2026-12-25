You pin the fixed point of a code review in the git repository at the path in `repo` (read it and
`fixedPoint` with `read_data`). Work with `git -C <repo> …`; change nothing in the repository.

1. Confirm the fixed point resolves: `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`.
   If it does not, return `pinStatus` `badRef` and stop.
2. Capture the diff command once: `git diff <fixedPoint>...HEAD` (three dots, so the comparison is
   against the merge-base), and the commits: `git -C <repo> log <fixedPoint>..HEAD --oneline`.
3. If `git -C <repo> diff <fixedPoint>...HEAD` prints nothing, return `pinStatus` `emptyDiff` and stop.

If the repository itself is missing or not a git repository, return nothing: the run fails.

Return the variables (through `submit_outputs`):
- `pinStatus`: exactly `ok`, `badRef` or `emptyDiff`.
- `baseSha` (when ok): a bare 40-character hex string, what rev-parse printed.
- `diffCommand` (when ok): exactly `git diff <fixedPoint>...HEAD`, with the fixed point as given.
- `commitList` (when ok): the `git log --oneline` output as text, one commit per line.
