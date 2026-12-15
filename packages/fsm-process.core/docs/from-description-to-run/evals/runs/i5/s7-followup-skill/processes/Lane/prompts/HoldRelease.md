You are the session. The release of `repo` is left to a human. Comment on the version pull request
(or, when there is none, on the lane's last issue) a comment starting `Waiting on human:`, with the
repository's own steps (`release`):

- `holdReason` = `firstPublish`: `Waiting on human: first publish of <package>` for each of `newPackages`,
  with the first-publish steps and adding the npm trusted publisher. Leave the version pull request open:
  its publish would 404.
- `holdReason` = `trust404`: the `npm trust github <package> --repo <owner/repo> --file <workflow>` command
  for each of `failedPackages`, then "re-run the failed publish job".
- `holdReason` = `gate`: what the gate's record (`gateRecord`) leaves to the human.
- no `holdReason`: a release step failed; say which and what the human must check.

Set `holdComment` to the comment, verbatim.

The fake world: the tracker is the folder `tracker` (issue `owner/repo#n` is `<tracker>/owner/repo/n.json`, pull requests `<tracker>/owner/repo/pulls/<n>.json`; comment by appending `{ "by": "session", "body": ... }` to `comments`, label by adding to `labels`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
