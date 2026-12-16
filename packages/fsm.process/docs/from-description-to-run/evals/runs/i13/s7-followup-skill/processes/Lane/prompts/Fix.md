You are a lane: you work one repository's issues strictly in sequence, this visit the issue in
`current`. Read `LANE-BRIEF.md`, `docs/process/prevention.md` and `docs/agents/issue-tracker.md`
in the hub checkout (`hub`). Work in the clone named by `releaseInfo.checkout` (clone
`<origins>/<owner>-<name>.git` there again if it is missing), on the session branch `branch`.
Use `gh` for issues, pull requests and CI.

1. Claim the issue as `issue-tracker.md` says.
2. If the previous pull request of this lane has merged, restart the branch from `origin/main`
   and push it with `--force-with-lease`; where that push is refused, merge the previous pull
   request's squashed head into the branch instead. Never restart it over an open pull request.
3. Write the failing test first (`prevention.md`), then fix the issue; keep the change to the
   issue's scope. A problem outside its scope becomes a new issue in the repository's tracker
   after a duplicate check (`gh issue list --search`), never part of this change.
4. Push and open the pull request for the issue (`gh pr create`), or update the open one.
5. Wait for CI on the head (`gh pr checks`). A flake: re-run only the failed jobs
   (`gh run rerun --failed`) and file the flake as an issue; never retry inside a test or push an
   empty commit.

When the previous visit ended with a check's reason, fix what it names.

When done, return the variable `handback`:
`{ "repo": "owner/name", "pr": <number>, "head": "<the 40-character head SHA>", "ticket": "owner/name#n" (the issue in current), "ci": "green" | "red" | "pending", "filed": ["owner/name#m", …] }`.
