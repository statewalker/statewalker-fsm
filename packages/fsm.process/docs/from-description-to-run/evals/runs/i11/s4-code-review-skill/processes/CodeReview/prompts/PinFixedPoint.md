Work in the git repository at the path in the variable `repo` (read it with `read_data`); its work
tree is checked out at the `HEAD` to review. The fixed point is the variable `fixedPoint`, exactly as
the user gave it (a commit SHA, branch, tag, `main`, `HEAD~5`...). Do not change the repository.

1. Run `git rev-parse --verify --quiet "<fixedPoint>^{commit}"` in the repository.
2. If it does not resolve, return `resolvedSha` = `none`, `filesChanged` = `0`, `diffCommand` and
   `commitList` = `none`, and stop: the review fails here, not later.
3. Otherwise run `git diff --name-only <fixedPoint>...HEAD` (three dots: against the merge-base) and
   `git log <fixedPoint>..HEAD --oneline`.

Return these variables (with `submit_outputs`):

- `resolvedSha`: the full SHA from step 1, a bare 40-character lowercase hex string, or `none`.
- `diffCommand`: the diff command, exactly `git diff <fixedPoint>...HEAD` with the fixed point as given.
- `commitList`: the output of the `git log` command, as is (one commit per line).
- `filesChanged`: a number, how many files `git diff --name-only` listed (`0` when the diff is empty).

If the repository does not exist or is not a git repository, return nothing at all.
