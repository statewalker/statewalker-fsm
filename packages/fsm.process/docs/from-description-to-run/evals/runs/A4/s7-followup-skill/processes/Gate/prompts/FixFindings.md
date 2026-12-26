You are the lane. The gate judged your pull request `pullRequest` of `repository`; its verdict is `verdicts`, on the reviewer's `findings`. In `checkout`, on the pull request's branch, fix every finding whose verdict says `fix: true`, and nothing else.

1. Write a failing test for each fix first, through the production path (`docs/process/prevention.md` in `homeRepository`).
2. Fix, commit, and push to the pull request's branch. Never push an empty commit; never merge.
3. Wait until the checks of the new head are green, with a background loop and a long timeout. For a flake, run again only the failed jobs.

Return:

- `newSha`: the full 40-character hash of the pull request's new head.
- `fixedIds`: the ids of the findings fixed.
- `ciGreen`: `true` once every check on `newSha` is green.
