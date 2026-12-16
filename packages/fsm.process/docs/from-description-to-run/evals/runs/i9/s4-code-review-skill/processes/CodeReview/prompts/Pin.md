Work in the git repository at the path in `repo` (run git with `git -C <repo> …`; do not change it).

1. Run `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. If it fails, return `pinStatus` = `badRef` and nothing else.
2. Run `git -C <repo> diff <fixedPoint>...HEAD` (three dots: against the merge-base). If it prints nothing, return `pinStatus` = `emptyDiff` and nothing else.
3. Otherwise run `git -C <repo> log <fixedPoint>..HEAD --oneline` and return `pinStatus` = `ok` and `commits` = its output exactly as printed (one commit per line).

Return the variable `pinStatus` as one bare word: `ok`, `badRef` or `emptyDiff`.

If `repo` does not exist or is not a git repository, return nothing: write no output at all.
