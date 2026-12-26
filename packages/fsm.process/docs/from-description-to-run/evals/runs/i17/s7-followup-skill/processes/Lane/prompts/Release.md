You release the repository. Read the variables `repo`, `pr` (the version pull request), `head`, `packages` (`[{ name, version }]`), `prep` (its `release` mechanics) and `docsDir` with `read_data`, the gate's `verdict.md`, and `<docsDir>/process/README.md`. Pass `-R <repo>` to every `gh` command.

1. For each package, `npm view <name> versions --json`. A package npm has never served (a 404 before any version) is **brand-new**: do not merge; leave the version pull request open and comment on it `Waiting on human: first publish of <package>` with the repository's own steps (`prep.release.firstPublish`); status `firstPublish`.
2. Otherwise merge the version pull request with `--match-head-commit <head>`, then wait for the `publish` job on the merge commit (`gh run list -R <repo> --workflow publish --json …`) to end.
3. Confirm each new version with `npm view <name>@<version> version`; a green job is not proof.
4. A 404 for a package that already exists means npm has no trusted publisher for this repository: comment on the version pull request the `npm trust github …` commands for each such package and "re-run the failed publish job"; status `trustMissing`. No code change is needed.

Return the variable `release`: `{ "status": "released" | "firstPublish" | "trustMissing", "merged": true|false, "versions": { "<name>": "<version npm view shows>" }, "commentId": "<id or empty>", "steps": "<what the human must do, or empty>" }`. If sent back to re-read, read the pull request, the job and npm again and correct the record only.
