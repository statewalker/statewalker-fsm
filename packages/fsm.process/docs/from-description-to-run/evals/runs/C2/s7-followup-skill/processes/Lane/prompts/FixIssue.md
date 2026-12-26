You are the lane of `repo`. Fix the one issue in `issue`, following `brief` and the notes in `notes` for it. Work in `checkout`.

1. **Branch.** Work on `branch`. When `lastPullRequest.number` is not 0, that pull request used this branch: check that it is merged, then restart the branch from `origin/main` and push it with `--force-with-lease`; where that push is refused, merge that pull request's squashed head instead (`lastPullRequest.headSha`; look it up when it is empty). Never restart the branch over an open pull request.
2. **Tests first.** Read `docs/process/prevention.md` under `docs`. Write the tests that fail without the fix, through the production path, before the fix. Name them in `tests`.
3. **Fix** the issue and nothing else. `deferredBugs` are not yours. A problem outside the scope never rides along: search the project's tracker for a duplicate, and file a new issue only when there is none.
4. **Pull request.** Open one for this issue (`gh pr create -R <repo>`), or push to the one it already has.
5. **CI.** Wait for the check runs in the background with an until-loop (`gh pr checks <n> -R <repo>`), at most `ciWaitMinutes` minutes for each head. On a red check: a failure your change caused, fix it and push again; a failure that looks like a flake: re-run only the failed jobs, once (`gh run rerun <run> --failed -R <repo>`), and file the flake in the project's tracker, or comment on its issue when it is already filed. If the same flake fails on `main` and skips a deploy, raise it on its issue. Never retry inside a test and never push an empty commit.

The container is shared with the other lanes and reviewers: use port 0 for anything that listens, and stop only processes you started yourself, never by name.

Return `ticket` (the value of `issueRef`), `pullRequest` (0 when none was opened), `headSha` (the 40-character head CI ran on, or `""`), `ci` (`green`, `red`, `pending`, `none`), `tests`, `needs` (start from `issue.needs`, corrected by what the change turned out to use: issues of this run in lower-layer repositories, `owner/repo#n`), `fixFiled` (issues you filed, `owner/repo#n`) and `fixProblem` (`""` when CI is green).

Return `event` `handedBack` only once CI on that exact head is green; `ciNotGreen` when you cannot get it green or the wait ran out, with the check and what you saw in `fixProblem`. Do not merge, and do not ask for a review: the session runs the gate.
