The repository is the folder named in `repo` (run git with `git -C <repo> …`); `HEAD` there is the work to review.

1. Run `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. When it fails, set `pinStatus` to `badRef` and stop.
2. Run `git -C <repo> diff <fixedPoint>...HEAD --stat` (three dots: against the merge-base). When it prints nothing, set `pinStatus` to `emptyDiff` and stop.
3. Otherwise set `pinStatus` to `ok`, `diffCommand` to exactly `git diff <fixedPoint>...HEAD` (the fixed point as given), and `commits` to the output of `git -C <repo> log <fixedPoint>..HEAD --oneline`.

Do not change the repository. When done, `pinStatus` is set, and with `ok` also `diffCommand` and `commits`.
