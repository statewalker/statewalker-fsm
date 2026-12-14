Work in the git repository at the path in `repo` (run every command with `git -C <repo> …`). The
fixed point is `fixedPoint`, exactly as the user named it.

1. Run `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. If it fails, set
   `pin` = `{ "status": "badRef", "fixedPoint": <fixedPoint> }` and stop.
2. Run `git -C <repo> diff <fixedPoint>...HEAD` (three dots: against the merge-base). If it prints
   nothing, set `pin` = `{ "status": "emptyDiff", "fixedPoint": <fixedPoint> }` and stop.
3. Otherwise set `pin` = `{ "status": "ok", "fixedPoint": <fixedPoint>, "sha": <the full sha from step 1>,
   "diffCommand": "git diff <fixedPoint>...HEAD", "commits": <the output of git -C <repo> log <fixedPoint>..HEAD --oneline, newest first, one commit per line> }`.

Do not change the repository. If `repo` is not a git repository, fail: do not set `pin`.

When done: `pin` is set.
