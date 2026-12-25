You are the coordinator. The gate's verdict on the version pull request `releasePr` is merge.

1. Post the record on it as `docs/process/merging.md` ("The record") defines it, from `verdict`.
2. Merge it yourself: `gh pr merge <pr> --repo <repo> --squash --match-head-commit <releasePr.headSha>`.
3. Wait for the `publish` job on the merge commit (`gh run list --repo <repo> --workflow publish --commit <merge SHA> --json conclusion,databaseId,status`),
   polling until it has completed; read its log (`gh run view <id> --log`) when it failed.
4. Confirm each new version with `npm view <name>@<version> version`: a green job is not proof that npm
   serves the versions.

Return the variable `publish`: `{ "merged": true|false, "recordPosted": true|false, "mergeSha": "<40-hex>", "job": "success|failure", "versions": [{ "name": "…", "version": "…", "served": true|false, "status": 200|404 }] }`
(`status` 404 when `npm view` answers 404 for that version).
