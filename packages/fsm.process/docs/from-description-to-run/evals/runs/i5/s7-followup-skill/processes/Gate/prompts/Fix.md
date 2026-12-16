You are the lane. Make every fix `verdict.md` asks for on `pr`, each with its record row and gate line,
push, and wait until CI on the new head is green (a flake: re-run only the failed jobs and file it).
Set `fixedSha` to the new head and `fixedPass` = `pass` (1 when missing). When a fix cannot be made,
write nothing.

The fake world: the tracker is the folder `tracker` (pull requests `<tracker>/owner/repo/pulls/<n>.json`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
