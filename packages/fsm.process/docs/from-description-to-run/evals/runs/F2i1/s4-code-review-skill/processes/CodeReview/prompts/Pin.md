Pin the fixed point in the variable `fixedPoint` against `HEAD` of the git repository at `repo`. Run
every command in that repository (`git -C "<repo>" …`), quote the fixed point, and only read: change
nothing there.

1. `git rev-parse --verify "<fixed point>^{commit}"`. If it does not resolve, return `event`:
   `unresolved`, and stop. Do not try another name for it.
2. `git diff --name-only "<fixed point>...HEAD"` (three dots: against the merge base). If it lists
   nothing, return `event`: `emptyDiff`, with `commit` and an empty `changedFiles`, and stop.
3. `git log "<fixed point>..HEAD" --oneline` (two dots).

Return the variables:

- `event`: `pinned`, `unresolved` or `emptyDiff`;
- `commit`: the full hash step 1 printed, bare;
- `changedFiles`: the paths step 2 listed;
- `commits`: the lines step 3 printed, as they are, one item per line; an empty list, returned all the
  same, when you stopped before.
