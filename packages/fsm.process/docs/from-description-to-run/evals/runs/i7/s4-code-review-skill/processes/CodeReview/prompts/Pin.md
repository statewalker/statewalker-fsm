Work in the git repository at the path in `repo` (run every command there, for instance `git -C <repo> …`). The fixed point is `fixedPoint`, exactly as the user wrote it.

1. Run `git rev-parse --verify <fixedPoint>^{commit}`. If it fails, return `pinStatus` = `badRef` and nothing else.
2. Run `git diff <fixedPoint>...HEAD` (three dots: the comparison is against the merge-base). If its output is empty, return `pinStatus` = `emptyDiff` and nothing else.
3. Otherwise return:
   - `pinStatus` = `ok`
   - `diffCommand` = the exact command, `git diff <fixedPoint>...HEAD`, with the fixed point as given
   - `commits` = the output of `git log <fixedPoint>..HEAD --oneline`, as one string, one commit per line
   - `baseSha` = the full SHA from step 1
   - `branch` = the output of `git rev-parse --abbrev-ref HEAD`

Do not change the repository. If `repo` is not a git repository (missing or unreadable), return nothing at all.
