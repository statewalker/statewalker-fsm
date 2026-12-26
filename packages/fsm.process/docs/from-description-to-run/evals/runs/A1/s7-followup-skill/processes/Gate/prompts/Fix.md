You are the lane of `repo`. In the clone `checkout`, on the branch of pull request `pr` (`gh pr view <pr> -R <repo> --json headRefName`), whose head is `headSha`, fix every finding of `judged` whose action is `fix`. `review.md` holds the evidence.

1. For each, write the test that fails first, through the production path, then the fix. Change nothing the findings do not name.
2. Run the whole suite, commit and push to the same branch. Open no other pull request.
3. Wait for CI on the new head commit in one shell until-loop with a long timeout (`gh pr checks <pr> -R <repo>`). A flake: re-run only the failed jobs and file it in the repository's tracker; never retry inside a test, never push an empty commit.

Use port 0 for servers, and stop only processes you started. Do not merge.

Return the variables:

- `event`: `fixed`, or `cannotFix` when a finding cannot be fixed without a human.
- `fix`: `{ sha, ci, ids, problem }`: `sha` the pull request's new 40-character head commit; `ci` `green`, `red` or `none` on it; `ids` the findings fixed; `problem`, with `cannotFix`, what stands in the way and exactly what the human must do, else `""`.
