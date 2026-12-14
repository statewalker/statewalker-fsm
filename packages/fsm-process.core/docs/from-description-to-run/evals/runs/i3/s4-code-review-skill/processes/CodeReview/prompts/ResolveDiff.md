Work in the git repository at the path in `repo` (run every git command there, e.g. `git -C <repo> …`).

1. Run `git rev-parse --verify <fixedPoint>^{commit}`. If it fails, set `diffStatus` to `badRef` and stop.
2. Run `git diff <fixedPoint>...HEAD` (three dots: against the merge-base). If the output is empty, set
   `diffStatus` to `empty` and stop.
3. Write the diff output to `diff.patch`. Set `diffCommand` to the exact command, with the fixed point
   filled in, and `commits` to the output of `git log <fixedPoint>..HEAD --oneline`.
4. Set `diffStatus` to `ok`.

If `repo` is not a readable git repository, write nothing and return no outputs: the step fails.

When done: `diffStatus` is `ok`, `badRef` or `empty`; with `ok`, `diff.patch`, `diffCommand` and `commits` are set.
