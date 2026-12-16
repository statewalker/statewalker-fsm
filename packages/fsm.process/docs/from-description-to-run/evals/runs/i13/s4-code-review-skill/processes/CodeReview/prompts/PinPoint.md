Work in the git repository at the path in the `repo` variable (use `git -C <repo> …`; do not change it). The fixed point is the `fixedPoint` variable, exactly as the user said it (a SHA, branch, tag, `main`, `HEAD~5`, …).

1. Run `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. If it fails, the fixed point does not resolve: return `pinStatus` `badRef` and nothing else.
2. Run `git -C <repo> diff --name-only <fixedPoint>...HEAD` (three dots: against the merge-base). If it lists no file, return `pinStatus` `emptyDiff` and nothing else.
3. Otherwise return:
   - `pinStatus`: `ok`
   - `baseSha`: the full 40-character hex SHA from step 1, bare (no quotes, no newline)
   - `diffCommand`: the string `git diff <fixedPoint>...HEAD`, with the fixed point exactly as given
   - `commitLog`: the output of `git -C <repo> log <fixedPoint>..HEAD --oneline`, as one string, one commit per line
   - `diffFiles`: the list of files from step 2

If the repository path does not exist or is not a git repository, return nothing: the step fails.
