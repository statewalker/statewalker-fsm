The lane's issues are handled; `rows` names their pull requests. As your last step, find the version pull request of `repo` ("version packages") that releases what was merged, as `release` describes it. It appears after the last merge, so wait for the workflow that opens it, and for CI on its head.

Name in `newPackages` each package it would publish that npm does not know at all (`npm view <package>` answers 404); an existing package with a new version is not one.

Return `event`: `versioned` with `versionPr`, `versionSha` (its full head SHA) and `newPackages`; or `event`: `noVersion` with `versionPr`: 0, an empty `versionSha` and an empty `newPackages` when nothing merged needs a release. Do not merge it: the coordinator gates and merges it.
