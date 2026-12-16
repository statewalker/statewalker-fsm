Release one repository, `releaseTarget` (`repo`, `checkout`, `versionPr`, `packages`, each package with `name`, `version` and `isNew`). The command lines are in the folder `bin`: `host` (pull requests, checks, merge, jobs) and `npm-view`. Read the repository's `PUBLISHING.md` for its own steps.

- **A brand-new package** (`isNew`): do not merge; its publish would 404. Leave the version PR open and comment on it `Waiting on human: first publish of <package>` followed by the repository's own first-publish steps. `releaseStatus` is `firstPublish`.
- Otherwise merge the version PR yourself, then wait for the `publish` job on the merge commit (a background until-loop on `host job-status`, never a foreground poll). Then confirm every new version with `npm-view <name>@<version>`: a green job is not proof.
  - npm serves every version: `releaseStatus` is `published`; `versions` lists each `name@version` npm serves.
  - **A 404 for a package that already exists** means npm has no trusted publisher for this repository (it holds back that package's dependents too). Comment on the version PR the `npm trust github …` commands for each package and "re-run the failed publish job". No code change. `releaseStatus` is `trustMissing`.

Write `posted.md`: what you merged and every comment you posted, verbatim. Return `releaseStatus`, `versions` (an array, empty when not published) and `releasedRepo` (the repo, `owner/name`).
