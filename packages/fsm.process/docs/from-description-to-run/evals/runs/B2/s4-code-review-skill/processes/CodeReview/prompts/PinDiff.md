Work in the repository `repo` (every command as `git -C '<repo>' …`); read only, change nothing in it.
`pin` is the fixed point exactly as the user said it: do not swap it for another ref.

1. `git rev-parse --verify '<pin>^{commit}'`. When git does not resolve it, return `event`: `badRef`
   and `gitError`: what git printed, on one line. Stop there.
2. `git diff --name-only '<pin>...HEAD'` (three dots: the comparison is against the merge-base).
   When it lists nothing, return `event`: `emptyDiff`, `sha`, and `changedFiles`: `[]`. Stop there.
3. `git log '<pin>..HEAD' --oneline` (two dots).

Return:

- `event`: `pinned`
- `sha`: the bare 40-character SHA step 1 printed
- `changedFiles`: the paths step 2 printed, one string each
- `log`: the lines step 3 printed, one string each, in git's order

When `repo` is not a git repository at all, return nothing and say so: that is not a bad ref.
