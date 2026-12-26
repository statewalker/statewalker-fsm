Pin the fixed point `point` in the git repository at `repo`. Only read the repository; change nothing in it.

Run, in this order, quoting the ref:

1. `git -C <repo> rev-parse --verify "<point>^{commit}"`: does the fixed point resolve?
2. the command in `diffCommand` with `--name-only` added: which files changed?
3. `git -C <repo> log "<point>..HEAD" --oneline` (two dots): which commits?

Return the variables:

- `commit`: the full 40-character SHA of step 1; the empty string when the ref does not resolve or the
  repository cannot be read.
- `changedFiles`: the paths of step 2, one entry each; an empty list when there are none.
- `commits`: the lines of step 3, one entry each, unchanged; an empty list when there are none.
- `event`: `pinned` when the fixed point resolves and at least one file changed; `unpinned` otherwise.

Do not try another ref in place of one that does not resolve.
