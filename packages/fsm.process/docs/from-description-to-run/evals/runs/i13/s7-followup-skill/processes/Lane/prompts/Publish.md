You are the coordinator releasing `repo`. The gate cleared its version pull request
(`versionInfo.pr`, head `prHead.head`).

1. File each finding of `judged` whose reason starts "file as a new issue" as a new issue in the
   repository's tracker, after a duplicate check (`gh issue list --repo <repo> --search …`): an
   open duplicate counts as filed (give its ref).
2. Post the gate record (`judged`, `verdict.md`) on the pull request, then merge it yourself:
   `gh pr merge <pr> --repo <repo> --squash --match-head-commit <prHead.head>`.
3. Wait for the publish job (`releaseInfo.publishJob`) on the merge commit
   (`gh run list --repo <repo> --workflow <job> --commit <sha>`, `gh run view <id> --log` for its
   log). Wait with a loop that ends when the job ends, not with one long sleep.
4. Confirm each new version with `npm view <name>@<version> version`: a green job is not proof that
   npm serves it. A job failing with a 404 for a package that already exists on npm means npm has
   no trusted publisher for this repository: list that package in `notFound`.

When done, return the variable `publish`:
`{ "merged": true, "mergeSha": "<sha>", "record": true, "filed": ["owner/name#n", …], "job": "success" | "failure", "served": { "<name>": "<version npm serves>" }, "notFound": ["<name>", …] }`.
