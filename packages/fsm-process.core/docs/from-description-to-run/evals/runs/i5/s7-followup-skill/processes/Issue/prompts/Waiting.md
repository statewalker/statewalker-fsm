You are the session. Leave the pull request (`pr`, if any) open and comment on the issue a comment that
starts `Waiting on human:` followed by the numbered, exact steps the human must take: from
`gateRecord` when the gate held it (the open critical finding, the decision), or, when there is no
`gateRecord`, the lane could not finish the fix (say what it needs, for example production credentials).
Set `waitingSteps` to the comment, verbatim. When the issue cannot take a comment (locked), write nothing:
the step fails.

The fake world: the tracker is the folder `tracker` (issue `owner/repo#n` is `<tracker>/owner/repo/n.json`, pull requests `<tracker>/owner/repo/pulls/<n>.json`; comment by appending `{ "by": "session", "body": ... }` to `comments`, label by adding to `labels`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
