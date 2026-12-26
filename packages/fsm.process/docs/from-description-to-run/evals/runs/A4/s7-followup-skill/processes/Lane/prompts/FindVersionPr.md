The lane's issues are done. Hand back the version pull request of `repository`: the open pull request that releases its packages, usually titled "version packages" (`mechanics` says how this repository makes it). Find it with `gh pr list -R <owner/repo> --state open --json number,title,headRefName,headRefOid`. A job makes it after a merge to `main`: when `results` holds a merged issue and it is not there yet, wait for that job with a background loop. Wait too until its checks are green (`gh pr checks`).

Do not merge it and do not change it.

For each package it would release (its diff shows them), look at `npm view <name> version`: a 404 means that npm has never seen the package.

Return:

- `event`: `versionFound`; or `nothingToRelease` when no version pull request is open and none is coming.
- With `versionFound`: `versionPr`, its number, digits only; `versionSha`, the full 40-character hash of its head; `packages`, `{ name, version, isNew }` for each package, `version` the new version and `isNew` `true` when npm has never seen the package.
