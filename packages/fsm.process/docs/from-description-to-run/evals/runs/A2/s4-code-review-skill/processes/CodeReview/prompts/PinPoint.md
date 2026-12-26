Pin the point the review starts from. Work in the git repository named by the `repo` variable, naming
it in every command (`git -C '<repo>' …`); `<fixed-point>` is the `fixedPoint` variable, exactly as the
user gave it. Quote both in the shell. Only read the repository: check out, commit and fetch nothing.

1. Confirm that the fixed point resolves: `git -C '<repo>' rev-parse --verify '<fixed-point>^{commit}'`.
   If it does not (or the repository cannot be read), stop: return `event` = `unresolved` and
   `problem`, one sentence quoting what git said. Do not try another revision in its place.
2. List what changes, against the merge-base: `git -C '<repo>' diff --name-only '<fixed-point>...HEAD'`
   (three dots). If it prints nothing, stop: return `event` = `emptyDiff`, `changedFiles` = `[]` and
   `problem`, one sentence saying that nothing changed since the fixed point.
3. List the commits: `git -C '<repo>' log '<fixed-point>..HEAD' --oneline` (two dots).

Return the variables:

- `event`: `pinned`, `unresolved` or `emptyDiff`.
- `sha`: for `pinned`, the bare 40-character id printed by step 1.
- `changedFiles`: for `pinned`, the paths printed by step 2, one string each.
- `commits`: for `pinned`, the lines printed by step 3, unchanged and in their order, one string each.
- `problem`: only for `unresolved` and `emptyDiff`.
