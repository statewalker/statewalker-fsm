List the packages the version pull request would release, and find the brand-new ones.

Read with `read_data`: `repository`, `pullRequest`, `headSha`, `releaseMechanics`.

From the version pull request's diff, take every package that would be published, with its new version. For each, ask `npm view <package> versions`: a package with no published version at all is brand-new. Change nothing.

Outputs:
- `packages` = a list of `{ "name", "version" (the new one), "brandNew" }`
- `event` = `newPackageFound` when at least one package is brand-new, else `noNewPackage`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when every package of the version pull request is listed and marked.
