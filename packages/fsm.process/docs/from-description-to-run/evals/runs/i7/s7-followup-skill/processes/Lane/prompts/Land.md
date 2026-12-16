Read `docs/process/merging.md` (the record) in the `docs` folder and the `tracker` folder's `README.md`.

For the pull request in `handback`:
1. Apply each fix the `verdict` lists (cheap fixes ride along in this pull request), push, and run CI until green.
2. Post the record on the pull request: every row of `verdict.fixes` and its gate line.
3. Merge with `expectedHeadSha` set to the head CI passed on.
4. Close the issue `current`.

Return `landed` as `{ "issue": "<ref>", "pr": <number>, "mergeSha": "<sha>", "findingsFixed": ["<finding> (<severity>)", …], "issuesFiled": ["owner/repo#n: <title>", …] }` (issues you or the reviewer filed along the way) and `landedIssue`: the issue's ref. If the merge is refused, return `landed` without `mergeSha`.
