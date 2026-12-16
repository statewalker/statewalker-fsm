Work in the git repository at the path in the `repo` variable (`cd` into it with Bash); the fixed point is the `fixedPoint` variable, exactly as the user said it.

1. Run `git rev-parse --verify --quiet <fixedPoint>^{commit}`. If it prints nothing, the fixed point does not resolve: return `baseSha` as an empty string, `changedFiles` as 0, `commits` as an empty string, and stop.
2. The diff command is `git diff <fixedPoint>...HEAD` (three dots: against the merge-base). Count the files it changes with `git diff --name-only <fixedPoint>...HEAD | wc -l`.
3. The commit list is the output of `git log <fixedPoint>..HEAD --oneline`.

If the `repo` path is not a git repository, return nothing and say so: the step fails.

Return the variables:
- `baseSha`: the bare 40-character hex SHA `git rev-parse` printed (no quotes), or `""`;
- `diffCommand`: `git diff <fixedPoint>...HEAD` with the fixed point filled in;
- `commits`: the `git log --oneline` output as one string, one commit per line;
- `changedFiles`: the number of changed files, an integer.
