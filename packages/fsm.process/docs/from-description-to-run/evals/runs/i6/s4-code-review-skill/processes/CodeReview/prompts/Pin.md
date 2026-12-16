Work in the git repository at the path in `repo` (use `git -C <repo> …`). Do not change the repository.

1. Run `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. If it fails, set `pinStatus` to `badRef` and stop.
2. The diff command is `git diff <fixedPoint>...HEAD` (three dots: compared with the merge-base). Run it in the repository; if it prints nothing, set `pinStatus` to `emptyDiff` and stop.
3. Otherwise set `pinStatus` to `ok`, `diffCommand` to the exact command `git diff <fixedPoint>...HEAD` (with the fixed point filled in), and `commits` to the output of `git -C <repo> log <fixedPoint>..HEAD --oneline` as text.

If `repo` is not a git repository or cannot be read, write nothing.

When done, `pinStatus` is set; when it is `ok`, `diffCommand` and `commits` are set too.
