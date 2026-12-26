1. Wait for the publish job on the merge commit `mergeSha` of `repo`, using a background until-loop with a long timeout (a poller in the foreground hits the 10-minute limit). `releaseNotes` names the job. When it fails on a CI flake, re-run only the failed jobs and file the flake in the project's tracker, unless `filed` or the tracker has it already; when the same flake fails on `main` and skips a deploy, say so on its issue.
2. Confirm each new version with `npm view <package>@<version> version`. A green job is not proof that npm serves the versions: only npm's answer counts.
3. Change no code, whatever the answer: a 404 for a package that already exists means npm has no trusted publisher for this repository, and the job holds back that package's dependents too.

Return the variable `packages`, one entry per package of the release: `[{ "name": "…", "version": "…", "existed": true | false, "status": "served" | "refused404" | "notServed" }]`. `existed` says whether npm knew the package before this release. `status` is `served` when `npm view` shows the version, `refused404` when the publish of the package failed with a 404, `notServed` for anything else, a dependent held back included.

Return also `newIssues`: `[{ "issue": "owner/repo#n", "title": "…" }]`, the issues you filed now, an empty list when none.
