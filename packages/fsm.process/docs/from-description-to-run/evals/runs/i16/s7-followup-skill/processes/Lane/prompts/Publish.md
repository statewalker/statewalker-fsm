Read the variables `repo`, `pr`, `head`, `versionPr`, `mechanics` and `docs` with `read_data`, and `<docs>/docs/process/README.md` (the release).

With the `gh` and `npm` CLIs, naming the repository in every `gh` command:

1. A brand-new package (npm has none of its versions: `npm view <name> versions --json` answers 404, and `mechanics.packages` has it unpublished): do not merge. Comment on pull request `pr`: first line `Waiting on human: first publish of <package>`, then the repository's own first-publish steps (`mechanics.release.firstPublish`). Status `firstPublish`.
2. Else merge pull request `pr` with `--match-head-commit <head>`, then wait for the `publish` job on the merge commit (`gh run list -R <repo> --workflow release.yml --json databaseId,headSha,status,conclusion`, then `gh run view`). Confirm each new version with `npm view <name>@<version> version`: a green job is no proof npm serves it. Status `released` when npm serves every version.
3. A 404 for a package that already exists means npm has no trusted publisher for this repository: comment on pull request `pr` the `npm trust github ...` commands for each package and "re-run the failed publish job". No code change. Status `trustMissing`.

Return the variable `publication`: `{ "status": "released | firstPublish | trustMissing", "versions": [{ "name": "...", "version": "...", "npm": true|false }], "comment": "<the comment posted, or empty>", "commentId": "<its URL or id, or empty>", "job": "<the publish run id, or empty>" }`. `npm` is true only when `npm view` showed that version.
