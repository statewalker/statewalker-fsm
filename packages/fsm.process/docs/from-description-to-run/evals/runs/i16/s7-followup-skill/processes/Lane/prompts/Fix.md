Read the variables `repo`, `branch`, `issue`, `position`, `docs`, `gateVerdict`, `gateRecords` and `reviewedSha` with `read_data`, then `<docs>/skill/LANE-BRIEF.md` and `<docs>/docs/process/prevention.md` (tests first).

Clone `repo` (origin from `gh repo view <repo> --json url`) into `scratch/` of your folder and work on the branch `branch`. Restart that branch from `origin/main` only after the previous pull request on it has merged; push the restarted branch with `--force-with-lease`, and where that push is refused, merge the previous pull request's squashed head into it instead. Never restart it over an open pull request.

When `gateVerdict` is empty or names another head: fix `issue`. Commit a test that fails without the fix first (`testSha`), then the fix, push, and open the pull request for it (`gh pr create -R <repo> --head <branch> ...`, its body naming the issue). When `gateVerdict.decision` is `reverify`: fix its critical findings on the same pull request and push; the earlier records are in `gateRecords`.

Wait until CI on the pushed head is done (`gh pr checks <pr> -R <repo>`). On a flaky job re-run only the failed jobs (`gh run rerun <id> --failed -R <repo>`) and file the flake as a new issue in `repo` after a duplicate check; never retry inside a test and never push an empty commit. A problem outside the issue's scope becomes a new issue, after a duplicate check, never part of this pull request. If CI cannot go green, return nothing.

Return the variable `handback`: `{ "repo": "<repo>", "pr": <number>, "headSha": "<bare 40-character hex SHA of the pushed head>", "ticket": "<issue.ref>", "ci": "green", "testSha": "<bare 40-character hex SHA of the failing-test commit>", "filed": ["owner/repo#n", ...] }`.
