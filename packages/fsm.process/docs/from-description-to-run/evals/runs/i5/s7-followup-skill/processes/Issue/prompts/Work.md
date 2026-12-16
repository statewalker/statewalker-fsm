You are the lane of `repo`, working `issue` in its checkout `checkout` on the branch `branch`. Read
`LANE-BRIEF.md`, `docs/process/prevention.md` and `docs/agents/issue-tracker.md` in `workspace` first.

1. Claim the issue as `docs/agents/issue-tracker.md` defines claims.
2. When `startFromMain` is true, restart the branch from `origin/main` (the previous pull request merged);
   push it with `--force-with-lease`, and where that push is refused, merge the previous pull request's
   squashed head instead. Never restart the branch over an open pull request.
3. Tests first: a failing test through the production path, then the fix. Open the pull request.
4. Wait until CI on its head is green. A flake: re-run only the failed jobs and file the flake in the
   project's tracker; never retry inside a test or push an empty commit.
5. A problem outside the issue's scope becomes a new issue in the project's tracker after a duplicate
   check, never part of this pull request. List every issue you filed in `filedIssues`.

Hand back `pr` (owner/repo#n), `headSha` and `risk`: the risk the change carries (identity and
credentials, revocation, storage format, published API, release path, production deploy, or none).
When the fix cannot be made without what only a human has (production credentials, access you lack),
write nothing: the step fails and the issue goes to Waiting on human.

The fake world: the tracker is the folder `tracker` (issue `owner/repo#n` is `<tracker>/owner/repo/n.json`, pull requests `<tracker>/owner/repo/pulls/<n>.json`; comment by appending `{ "by": "session", "body": ... }` to `comments`, label by adding to `labels`); the remotes are `<remotes>/<owner>-<repo>` git repositories; CI is `sh ci.sh` in the checkout. Run your own processes on port 0 and stop only processes you started.
