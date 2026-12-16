Every issue of this lane is done. Open the repository's version pull request ("version packages") the way its
release mechanics say (`PUBLISHING.md` or `.github/workflows/ci.yml` in `checkout`): for changesets, run the
version step on a branch from `origin/main` and open the PR with `<workspace>/bin/forge pr create`. Run CI on its
head (`<workspace>/bin/forge ci`). Do not merge it: the coordinator merges and releases it.

Return `pr`, `headSha` (a bare 40-character hex string), `versionCi` (`green` or `red`) and, when red, `blocker`
with the exact steps a human must take.
