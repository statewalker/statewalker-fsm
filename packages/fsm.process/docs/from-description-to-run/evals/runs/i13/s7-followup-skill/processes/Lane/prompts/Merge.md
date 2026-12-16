You are the lane. The gate cleared pull request `prHead.pr` of `repo` at head `prHead.head` for
the issue in `current`. As `docs/process/merging.md` (hub checkout `hub`) says:

1. File each finding of `judged` whose reason starts "file as a new issue" as a new issue in the
   repository's tracker, after a duplicate check (`gh issue list --repo <repo> --search …`): an
   open duplicate counts as filed (give its ref). Never fix it in this pull request.
2. Post the gate record on the pull request: one comment with the record rows of `judged`
   (`verdict.md`) and the gate line `judged.gate` as its last line.
3. Merge it with the expected head: `gh pr merge <pr> --repo <repo> --squash --match-head-commit <prHead.head>`.
   If the head moved, do not merge: stop with nothing returned.
4. Close the issue with a comment naming the pull request.

When done, return the variable `merged`: `{ "pr": <number>, "mergeSha": "<merge commit SHA>", "expectedHead": "<prHead.head>", "record": true, "closed": true, "filed": ["owner/name#n", …] }`.
