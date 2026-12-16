Read `docs/process/README.md` (the release) in the `docs` folder, `repo.md` and the `tracker` folder's `README.md`.

- **A brand-new package** (`firstPublish` true, or a package never published): do not merge the version pull request `handback`, its publish would 404. Comment `Waiting on human: first publish of <package>` on it with the repository's own steps. `status`: `firstPublish`.
- Otherwise merge it, wait for the `publish` job on the merge commit, then confirm the new versions with `npm view` (a green job is not proof). `status`: `published`.
- **A 404 for a package that already exists** means npm has no trusted publisher for this repository: comment the `npm trust github …` commands and "re-run the failed publish job" on the version pull request. No code change. `status`: `trustMissing`.

Return `release` as `{ "status": "published" | "firstPublish" | "trustMissing", "versions": ["<package>@<version>", …], "steps": "<the exact steps commented, when not published>" }`.
