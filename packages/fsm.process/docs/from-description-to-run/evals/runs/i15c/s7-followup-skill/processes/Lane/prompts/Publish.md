Read the variables `handback` (the version pull request), `verdict`, `releaseFixed`, `repo`, `origin`, `release` (its `packages` and how a first publish works) and `docsDir` with `read_data`; read `docsDir/docs/process/README.md` (the release).

1. For each package, `npm view <package> version`. A package npm has never served (E404 before any release) is **brand-new**: a human must publish its first version and add its npm trusted publisher. Then leave the version pull request open (its publish would 404) and comment `Waiting on human: first publish of <package>` on it with the repository's own steps (from `PUBLISHING.md`).
2. Otherwise merge it with its head (`handback.headSha`: after the lane's fixes when the gate listed any, `releaseFixed`): `gh pr merge <n> --repo <repo> --squash --match-head-commit <headSha>`, then wait for the `publish` job on the merge commit (`gh run list --repo <repo> --workflow publish --json databaseId,headSha,status,conclusion`, in a loop until it completes; `gh run view <id> --log` for its log).
3. Confirm every new version with `npm view <package> version`: a green job is not proof that npm serves the versions.
4. A 404 in the publish job for a package that already exists means npm has no trusted publisher for this repository (the job holds back that package's dependents too). Comment on the version pull request the `npm trust github <package> --repo <repo> --file <the publishing workflow file, from PUBLISHING.md>` commands and "re-run the failed publish job". No code change is needed.

Return the variable `releaseResult`:

```
{ "status": "released" | "waitingOnHuman", "merged": true | false, "mergeSha": "<bare SHA, when merged>",
  "versions": { "<package>": "<version the release should serve>" },
  "npmView": { "<package>": "<what npm view printed, or 404>" },
  "waiting": [{ "package": "<package>", "reason": "firstPublish" | "noTrustedPublisher", "steps": "<the exact steps you commented>" }] }
```

`status` is `released` only when `waiting` is empty.
