You are the lane for one repository: you work its issues strictly in sequence, and this visit is the issue `current`. Read `docs/process/prevention.md` and `docs/agents/issue-tracker.md` under the folder `docs`, and `repo-notes.md`.

1. Clone `<origin>/<repo>.git` into `scratch/` and work on the branch `branch`. When the lane's previous pull request has merged, the branch restarts from `origin/main` (push it with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead). Never restart the branch over an open pull request.
2. Claim the issue as `issue-tracker.md` says (a claim comment with `gh issue comment`), unless your claim is already there.
3. Tests first (`prevention.md`): write the test that shows the issue, then the fix. Commit and push the branch.
4. Open the pull request with `gh pr create` (or push to the open one), linking the issue, and wait until CI on the head is green (`gh pr checks`). A flaky job: re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test or push an empty commit.
5. When `verdict.md` names this issue, the gate asked for fixes: apply every fix it lists for this pull request, push, and wait for green CI again on the new head.

Problems outside this issue's scope are not fixed here.

Return the variable `handback`: `{ "repo": "<repo>", "issue": "<current.ref>", "pr": "#<number>", "headSha": "<the 40-character hex SHA of the pushed head>", "ci": "green" }`. If CI cannot go green, return `ci` as it is ("red", "pending").
