Confirm the fixed point of a code review. Read the `repo`, `point` and `diffCommand`
variables, and run in the folder `repo` (quote `point` in the shell; change nothing there):

1. `git rev-parse <point>`: does it resolve to a commit?
2. `diffCommand` with `--name-only` added (three dots, so the comparison is against the
   merge-base): the files the diff changes.
3. `git log <point>..HEAD --oneline` (two dots): the commits.

Use `point` as it was given: do not replace a ref that does not resolve by a likely one. If `repo`
itself is missing or is no Git repository, return no `event`: say so and stop.

Return the variables:

- `event`: `pinned` when it resolves and the diff is non-empty; `badRef` when it does not resolve;
  `emptyDiff` when it resolves and the diff changes nothing.
- `resolvedSha`: the bare 40-character commit id; `""` when it does not resolve.
- `changedFiles`: a list of the files of step 2; `[]` when there are none.
- `commits`: the output of step 3 as it is; `""` when there is none.
