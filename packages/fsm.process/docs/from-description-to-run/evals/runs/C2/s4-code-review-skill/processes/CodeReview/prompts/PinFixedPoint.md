Pin the fixed point `fixedPoint` in the git repository at `repo`. Whatever the user said is the fixed point: use it as it is. Only read the repository.

In this order, each command run with `git -C '<repo>'`:

1. Confirm that it resolves: `git rev-parse --verify '<fixedPoint>^{commit}'`. When git says there is no such revision, return `event` `badRef`, `resolved` and `commits` empty, `changedFiles` `[]`, and stop.
2. Confirm that the diff is not empty: `git diff --name-only '<fixedPoint>...HEAD'` (three dots: the comparison is against the merge-base).
3. Note the commits: `git log '<fixedPoint>..HEAD' --oneline` (two dots).

Return the variables:

- `event`: `pinned` when the diff names at least one file, `emptyDiff` when it names none;
- `resolved`: the full commit id step 1 printed, a bare hexadecimal string;
- `changedFiles`: the paths step 2 printed, as a list;
- `commits`: what step 3 printed, as it is (empty when it printed nothing).

If `repo` is not a readable git repository, or a command fails for another reason than an unknown revision, submit nothing and say why.
