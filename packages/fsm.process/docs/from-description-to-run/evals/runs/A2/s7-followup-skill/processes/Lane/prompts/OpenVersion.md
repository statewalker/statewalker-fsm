The lane's issues are done. Hand back the version pull request of `repo` ("version packages"), as `releaseMechanics` says it comes to
be. Name the repository with `-R <repo>` in every `gh` command. Do not merge it.

1. Find it (`gh pr list -R <repo>`), wait for its checks with a background until-loop and a long timeout. When the repository has
   no version pull request and none is coming, because nothing merged changes a package, return `event` `noVersion`.
2. Read its diff: the packages it releases and their new versions. For each, ask npm (`npm view <package> version`): one npm has
   never served is brand-new. Look in the package's dependencies for packages of other repositories whose coming version this
   release needs.
3. Look at `waiting`: when work already merged is incomplete or unsafe to ship without a pull request left open, return `event`
   `needsHuman` with `humanReason` saying which and why.

Return `event` `handedBack` and `handback`: `ref` (exactly the item's `ref`), `pullRequest` (`owner/repo#n`), `branch` (its head branch),
`headSha` (40 characters), `ci`; and `versionInfo`: `packages` (`name`, `version`), `newPackages` (names npm has never served),
`needs` (names, empty when none).
