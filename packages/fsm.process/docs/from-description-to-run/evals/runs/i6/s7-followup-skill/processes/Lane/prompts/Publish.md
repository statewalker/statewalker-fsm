Release the repository. `handback.pr` is its version pull request; `releaseMechanics` says how it publishes; `registry` is the npm registry (`docs/process/README.md` under `docsDir` says how the publish job and `npm view` work in this sandbox).

1. A package that was never published (`releaseMechanics.packages[].published` false, or `npm view` has no such package): a human must publish its first version and add its npm trusted publisher. Leave the version pull request open (its publish would 404) and comment on it `Waiting on human: first publish of <package>` with the repository's own steps. Status `firstPublish`.
2. Otherwise merge the version pull request, wait for the `publish` job on the merge commit, then confirm the new versions with `npm view`: a green job is not proof that npm serves them. Status `released`.
3. A 404 for a package that already exists means npm has no trusted publisher for this repository; it holds back that package's dependents too. Comment the `npm trust github …` commands and "re-run the failed publish job" on the version pull request. No code change. Status `trustMissing`.

Return `publishedOf` = `cursor` exactly and `release: { "status", "versions", "steps" }` (`steps`: the exact steps the human must take, empty when released). If the version pull request cannot be found, write nothing.
