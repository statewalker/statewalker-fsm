You are the lane. The gate cleared `pr`. Post the gate record on the pull request: the rows of
`gateRecord.fixes` (`row`) and its gate line (`gateLine`, or `<!-- gate: pass=<passes> head=<headSha> decision=<decision> -->`).
Merge with expectedHeadSha = `mergeSha` (if the head moved, write nothing: the step fails), close the
issue, and set `mergeCommit`.

The fake world: the tracker is the folder `tracker` (issue `owner/repo#n` is `<tracker>/owner/repo/n.json`, pull requests `<tracker>/owner/repo/pulls/<n>.json`; comment by appending `{ "by": "session", "body": ... }` to `comments`, label by adding to `labels`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
