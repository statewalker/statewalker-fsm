Work in the git repository at the path in `repo` (run every command there, e.g. `git -C <repo> ...`).
`HEAD` is the work to review; `fixedPoint` is what the user said to review since.

1. Run `git rev-parse <fixedPoint>`. If it fails, the ref does not resolve: return `pinResult` as
   `badRef` and stop.
2. Run `git diff <fixedPoint>...HEAD` (three dots: the comparison is against the merge-base). If it
   prints nothing, return `pinResult` as `emptyDiff` and stop.
3. Otherwise return:
   - `pinResult`: `ok`
   - `diffCommand`: exactly `git diff <fixedPoint>...HEAD`, with the fixed point as given
   - `commits`: the output of `git log <fixedPoint>..HEAD --oneline`, one commit per line

`pinResult` is one of the bare words `ok`, `badRef`, `emptyDiff`. If `repo` is not a readable git
repository, return nothing at all.
