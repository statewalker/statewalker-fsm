You are the lane of `repo`. Your last step is the repository's version pull request ("version packages"),
following the release mechanics in `release` (the repository's own `PUBLISHING.md` or `ci.yml`).

When `mergedIssues` is empty, nothing in this lane needs a release: set `releaseState` to `none` and stop.
Otherwise open (or find) the version pull request, wait until CI on its head is green, and hand it back:
`releaseState` = `opened`, `versionPr` (owner/repo#n), `headSha`, and `newPackages`: the packages it
would publish for the first time (`[]` when none).

The fake world: the tracker is the folder `tracker` (issue `owner/repo#n` is `<tracker>/owner/repo/n.json`, pull requests `<tracker>/owner/repo/pulls/<n>.json`; comment by appending `{ "by": "session", "body": ... }` to `comments`, label by adding to `labels`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
