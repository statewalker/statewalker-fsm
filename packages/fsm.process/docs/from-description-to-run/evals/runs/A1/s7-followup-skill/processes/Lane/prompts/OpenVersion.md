Every issue of the lane is done. Hand back the version pull request of `repo` ("version packages"), as `mechanics` describes it. Do not merge it.

1. Find it: `gh pr list -R <repo> --state open`. Its bot may need a moment after the last merge.
2. Wait for CI on its head commit in one shell until-loop with a long timeout (`gh pr checks <pr> -R <repo>`). A flake: re-run only the failed jobs and file it in the repository's tracker.
3. Read which packages it releases, with their new versions, and check which of them npm has never served (`npm view <package> version` answers 404).

Return the variables:

- `event`: `versioned`, or `nothingToRelease` when the merged work leaves no version pull request due.
- `version`, left out with `nothingToRelease`: `{ pr, sha, ci, packages, newPackages }`: `pr` its number; `sha` its 40-character head commit; `ci` `green`, `red` or `none`; `packages` each package as `name@version`; `newPackages` the names npm has never served, empty when none.
