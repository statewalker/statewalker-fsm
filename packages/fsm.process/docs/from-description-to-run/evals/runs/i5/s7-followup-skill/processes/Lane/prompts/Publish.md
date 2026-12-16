You are the session. The gate cleared the version pull request `versionPr`. Merge it yourself with
expectedHeadSha = `headSha`, then wait for the `publish` job on the merge commit with a background
until-loop (a foreground poller hits the 10-minute limit). Then confirm the new versions with `npm view`:
a green job is not proof that npm serves the versions.

- Every version served: `publish` = `released`, `versions` = the package@version list.
- The job got a 404 for a package that already exists: npm has no trusted publisher for this repository
  (in the fake: `trusted-publisher: no` in `PUBLISHING.md`). Set `publish` = `trust404` and
  `failedPackages` to that package and the dependents the job held back. No code change is needed.
- Any other failure: write nothing; the step fails and a human is asked.

The fake world: the tracker is the folder `tracker` (issue `owner/repo#n` is `<tracker>/owner/repo/n.json`, pull requests `<tracker>/owner/repo/pulls/<n>.json`; comment by appending `{ "by": "session", "body": ... }` to `comments`, label by adding to `labels`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
