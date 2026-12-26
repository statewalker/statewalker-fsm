Pin the fixed point of a code review. The git repository is the folder named by the variable `repo`;
the fixed point is the variable `fixedPoint`. Only read the repository: run every git command as
`git -C "<repo>" …` and change nothing in it.

1. Confirm that the fixed point resolves: `git -C "<repo>" rev-parse --verify "<fixedPoint>^{commit}"`.
   When it does not, return `event`: `badRef` and `problem`: git's own message. Do not guess another
   fixed point.
2. List the files the diff touches: `git -C "<repo>" diff --name-only "<fixedPoint>...HEAD"` (three
   dots: the comparison is against the merge-base). When there is none, return `event`: `emptyDiff`
   and `problem`: one sentence naming the two ends compared.
3. List the commits: `git -C "<repo>" log "<fixedPoint>..HEAD" --oneline`.

When both hold, return with `submit_outputs`:

- `event`: `pinned`
- `resolved`: the commit of step 1, a bare 40-character hex string
- `changedFiles`: the paths of step 2, one per entry
- `commits`: the lines of step 3 as git prints them, one per entry

Do not review anything: later steps do. When the previous visit was sent back, change only what its
reason names.
