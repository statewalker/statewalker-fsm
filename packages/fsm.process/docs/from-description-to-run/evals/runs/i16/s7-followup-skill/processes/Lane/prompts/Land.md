Read the variables `repo`, `pr`, `head`, `issue`, `gateVerdict`, `branch` and `docs` with `read_data`, and `<docs>/docs/process/merging.md` for the record.

With the `gh` CLI, naming the repository in every command: apply every fix of `gateVerdict.fixes` on `branch` in a clone in `scratch/` of your folder (none: nothing to push), push, and wait until CI on the new head is green (a flaky job: re-run only the failed jobs and file the flake as a new issue; never push an empty commit). Then post the gate record on the pull request: each fix's `row` and its `gateLine`, as `merging.md` lays the record out. Merge the pull request with the head you expect (`gh pr merge <pr> -R <repo> --squash --match-head-commit <sha>`), and close `issue` if the merge did not.

If the merge is refused, merge nothing else: record what the repository holds.

Return the variable `landing`: `{ "ticket": "<issue.ref>", "pr": <pr>, "mergedSha": "<bare 40-character hex SHA of the merge commit>", "closed": true|false, "recordPosted": true|false, "fixed": ["<id of each fix applied>"], "filed": ["owner/repo#n"] }`.
