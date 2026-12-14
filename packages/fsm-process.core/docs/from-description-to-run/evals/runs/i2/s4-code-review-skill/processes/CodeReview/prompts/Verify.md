Work in the repository at the path in `repo` (use `git -C <repo> …`).

1. Run `git rev-parse <fixedPoint>`. If it fails, set `pinStatus` to `badRef` and stop.
2. Run `git diff <fixedPoint>...HEAD` (three dots: against the merge-base). If it prints nothing,
   set `pinStatus` to `emptyDiff` and stop.
3. Otherwise set `pinStatus` to `ok`, `diffCommand` to the exact diff command you ran (with
   `-C <repo>`), and `commitList` to the output of `git log <fixedPoint>..HEAD --oneline`.

Done when `pinStatus` is set, and, when it is `ok`, `diffCommand` and `commitList` too.
