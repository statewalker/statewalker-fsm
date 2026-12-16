Work in the git repository at the absolute path in `repo` (run every git command with `git -C <repo>`).
The fixed point is the ref in `fixedPoint`, exactly as the user gave it.

1. Run `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. If it fails, set `pinStatus` to `badRef` and stop.
2. Otherwise set `baseSha` to the full SHA it printed, and run `git -C <repo> diff <fixedPoint>...HEAD` (three dots:
   the comparison is against the merge-base). If it prints nothing, set `pinStatus` to `emptyDiff` and stop.
3. Otherwise set `pinStatus` to `resolved`, `diffCommand` to exactly `git diff <fixedPoint>...HEAD` (with the
   fixed point as given, not the SHA), and `commits` to the output of `git -C <repo> log <fixedPoint>..HEAD --oneline`,
   one commit per line.

Do not review anything here. If `repo` does not exist or is not a git repository, write no output at all.

When done: `pinStatus` is set; when it is `resolved`, `baseSha`, `diffCommand` and `commits` are set too.
