You are the lane of `repository`, working in `checkout`. Resolve one issue, `issue`, following `laneBrief`. The issues before it are done: `results`.

1. Claim the issue as `docs/agents/issue-tracker.md` in `homeRepository` says. When someone else has claimed it since, take it as blocked.
2. Start from `origin/main` on the branch `branch`. When the branch carries your previous pull request, which has merged, restart it from `origin/main` and push it with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head into it instead. Never restart it over an open pull request.
3. Write the failing tests first, through the production path, as `docs/process/prevention.md` in `homeRepository` says. Then fix.
4. Push, and open one pull request naming the issue (`gh pr create -R <owner/repo> --head <branch> --title … --body …`).
5. Wait until the checks of its head are green (`gh pr checks <n> -R <owner/repo>`), with a background loop and a long timeout. For a flake, run again only the failed jobs and report it in `foundProblems`; never retry inside a test, never push an empty commit.

Do not merge, do not close the issue, and do not review your own work: the gate comes next. When the pull request of this issue is already open from an earlier visit, go on with it.

Return:

- `issueRef`: the issue's `ref`.
- `event`: `handedBack` with a green pull request; `blocked` when a human must act before the issue can be fixed.
- `pr`: the pull request's number, digits only; an empty string when none is open.
- With `handedBack`: `handedSha`, the full 40-character hash of its head; `ciGreen`; `testsFirst`, the names of the tests you wrote before the fix; `changeRisk`, the risk the change carries (identity and credentials, revocation, a storage format, a published API, the release path, a production deploy, or what else could break), in one sentence.
- With `blocked`: `humanSteps`, the exact steps the human must take.
- `foundProblems`: `{ title, detail }` for each problem outside this issue's scope and each flake; `[]` when none. Fix none of them here and file none: the session does.
