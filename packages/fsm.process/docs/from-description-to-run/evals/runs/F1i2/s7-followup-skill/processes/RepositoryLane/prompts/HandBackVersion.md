You are this repository's lane, at its last step. Find the open version pull request ("version packages") that `releaseMechanics` describes, after the merges in `results`; give its automation the time to update it. Wait for the check runs on its head with a background until-loop that gives up after `waitLimit`. Do not merge it.

Name the repository in every command (`gh … -R <repository>`).

Claim one of:

- `versionHandedBack`: `pullRequest` (its URL), `headSha` (bare 40-character hex), `ci` = `green`, `packages`: each `{ name, version, brandNew }` it would release, `brandNew` true when npm has no version of that name.
- `noRelease`: there is no open version pull request.
- `heldForHuman`: the version pull request exists but its checks cannot be made green; `pullRequest`, `headSha`, `packages` and `humanSteps`.
