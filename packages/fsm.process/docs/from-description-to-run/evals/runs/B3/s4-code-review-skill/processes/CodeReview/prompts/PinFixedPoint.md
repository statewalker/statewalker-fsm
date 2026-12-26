Pin the fixed point `point` in the git repository `repo` (an absolute path outside your folder; name it in every command with `git -C`). Only read the repository.

In this order:

1. `git -C <repo> rev-parse --verify '<point>^{commit}'`. When it fails because the fixed point does not resolve, stop here: return `event` `notReviewable`, `resolvedSha` `""`, `changedFiles` `[]` and `commits` `[]`. Try no other name in its place.
2. `git -C <repo> diff --name-only '<point>...HEAD'` (three dots: against the merge-base) gives `changedFiles`.
3. `git -C <repo> log '<point>..HEAD' --oneline` gives `commits`, one string per line, as printed.

Return the variables:

- `event`: `pinned` when the diff touches at least one file, else `notReviewable`;
- `resolvedSha`: the full hexadecimal commit step 1 printed, nothing else;
- `changedFiles`: the paths step 2 printed, `[]` when it printed none;
- `commits`: the lines step 3 printed.

When `repo` is not a git repository at all, return nothing and say so.
