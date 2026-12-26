The gate cleared the version pull request `handback.pull` of `repo`. `gate.json` holds its verdict: `head`, `records`, `gateLine`.

1. Post the record as one comment on the pull request: the rows of `records` under the record's table header (as `docs/process/merging.md` in the folder `docs` shapes it; no rows: one row saying none), then `gateLine` on a line of its own. Copy both exactly, except that `<the fixed head>` becomes `head`.
2. Merge it, squashed, only at that head: `gh pr merge <pull> -R <repo> --squash --match-head-commit <head>`.
3. Read what was merged: a fix at the gate may have changed a version in `packages`.

Return `event`:

- `merged`: `mergeCommit`, the commit on `main`, 40 hexadecimal characters (`gh pr view <pull> -R <repo> --json mergeCommit`), and `packages`, `{ name, version, isNew }` each, the versions those of the merged commit. Do not wait for the publish job: the next step does.
- `mergeRefused`: the repository refused the merge; do not force it. Return `detail`, the reason.

When you were sent back after merging, do not merge again: read the commit.
