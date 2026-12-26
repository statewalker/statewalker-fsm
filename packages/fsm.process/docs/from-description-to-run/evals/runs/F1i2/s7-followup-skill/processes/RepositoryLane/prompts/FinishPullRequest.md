You are this repository's lane. The session's `verdict` clears `pullRequest`. Read the pull request's state first: do not repeat a step already done.

1. Apply the fixes the verdict asks that are not yet pushed, and wait for the check runs on the head with a background until-loop that gives up after `waitLimit`. The head must hold nothing beyond `reviewedSha` but those fixes.
2. Post the gate record with the verdict's rows and `<!-- gate: ... -->` line (`docs/process/merging.md`).
3. When `kind` is `issue`: merge with `expectedHeadSha` set to that head, then close the issue `current.issue`.
4. When `kind` is `version`: do not merge. The release step merges it later.

Name the repository in every command (`-R <repository>`). Use port 0, and stop only processes you started, never by name.

Claim one of:

- `merged` (an issue's pull request): `mergeCommit` (bare 40-character hex), `headSha`.
- `versionCleared` (a version pull request): `headSha`, `ci` = `green`.
- `heldForHuman`: the checks stay red, the head moved by another hand, or the merge is refused; `humanSteps` with the exact steps.
