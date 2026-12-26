Check the fixed point and capture the commit list, before any reviewer is started.

Read with `read_data` the variables `repository` (the git repository's folder) and `pinnedFixedPoint`. Only read the repository: no checkout, fetch, commit or other change. Quote the ref in the shell.

1. `git -C <repository> rev-parse --verify "<fixed-point>^{commit}"`: does the fixed point resolve? A bad ref ends here.
2. `git -C <repository> diff "<fixed-point>...HEAD"` (three dots, so the comparison is against the merge-base): is it empty? Only committed changes count; do not include uncommitted ones.
3. `git -C <repository> log "<fixed-point>..HEAD" --oneline`: the commit list.

Outputs:

- `fixedPointResolves`: true or false.
- When it resolves: `diffEmpty` (true or false) and `commits` (the whole output of the log command, unchanged).
- `event`: `captured` when the ref resolves and the diff is non-empty; `notReviewed` when the ref is bad or the diff is empty.

## How the previous visit ended

When your last answer was sent back, change only what the reason names.

Done when the outputs say whether the fixed point resolves, whether the diff is empty, and hold the commit list.
