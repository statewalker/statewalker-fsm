The gate cleared pull request `handback.pull` of `repo`. `gate.json` holds its verdict: `head`, `records` (the record rows), `gateLine`.

1. Post the record as one comment on the pull request: the rows of `records` under the record's table header (as `docs/process/merging.md` in the folder `docs` shapes it; no rows: one row saying none), then `gateLine` on a line of its own. Copy both exactly, except that `<the fixed head>` becomes `head`.
2. Merge it, squashed, only at that head: `gh pr merge <pull> -R <repo> --squash --match-head-commit <head>` (`expectedHeadSha` in a tool that names it so).
3. Close the issue `current.ref` if the merge has not closed it.

Return `event`:

- `merged`: `mergedPull` (the number, digits only) and `mergeCommit` (the commit on `main`, 40 hexadecimal characters: `gh pr view <pull> -R <repo> --json mergeCommit`).
- `mergeRefused`: the repository refused the merge. Do not force it and do not merge another head; comment `Waiting on human: ` with the reason on the issue, and return `refusal`, the reason.

When you were sent back after merging, do not merge again: read both values.
