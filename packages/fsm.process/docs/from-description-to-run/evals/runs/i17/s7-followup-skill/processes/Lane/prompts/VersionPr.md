Read the variables `repo`, `branch`, `prep` (its `release` mechanics) and `docsDir` with `read_data`, and `<docsDir>/process/README.md` for the release. If `verdict.md` exists, this is a return from the gate: read it and apply exactly the fixes it lists.

In a clone in `scratch/` (`gh repo clone <repo> scratch/repo`; `-R <repo>` on every `gh` command), open the repository's version pull request ("version packages") the way `prep.release.versionPr` says, on branch `branch` (restarted from `origin/main` now that the last issue's pull request merged), and wait for CI on its head. On a flaky job re-run only the failed jobs.

Return the variable `handback`: `{ "repo": "<repo>", "pr": <number>, "headSha": "<bare 40-character hex SHA>", "ticket": "version", "ci": "green" | "red" | "pending", "packages": [{ "name": "<package>", "version": "<new version>" }] }`.
