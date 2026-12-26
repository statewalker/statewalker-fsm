Read the variables `repo`, `current`, `pr`, `head` and `docsDir` with `read_data`, the gate's `verdict.md`, and `<docsDir>/process/merging.md` for the record. Pass `-R <repo>` to every `gh` command.

1. If `verdict.md` lists fixes, apply them in a clone in `scratch/` on the pull request's branch, push, and wait for CI on the new head; that head is the one you merge.
2. Post the gate record on the pull request: the record rows and `<!-- gate: ... -->` lines from `verdict.md`.
3. Merge the pull request with `expectedHeadSha` set to the head you pushed or `head` (`gh pr merge <pr> -R <repo> --squash --match-head-commit <sha>`).
4. Close `current.ref` if the merge did not.

Return the variable `landing`: `{ "pr": <pr>, "merged": true|false, "mergeSha": "<bare 40-character hex SHA or empty>", "recordPosted": true|false, "closed": true|false }`, as GitHub shows them after your steps; never report a merge GitHub refused. If you are sent back to re-read, read the pull request and the issue and correct the record only; do not act again.
