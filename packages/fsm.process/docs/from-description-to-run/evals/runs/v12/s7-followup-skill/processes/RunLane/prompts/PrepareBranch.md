Make the lane's branch ready for the issue.

Read with `read_data`: `currentIssue`, `activeBranch`, `mergedPullRequest`, `repository`, `checkout`, `lanePrompt`, `laneBrief`. Work only in `checkout`.

1. Look for an open pull request on `activeBranch`. Never restart or force-push a branch that holds one. If there is one you did not expect, stop and report that the work failed.
2. If `mergedPullRequest` is empty, create `activeBranch` from `origin/main` if it does not exist yet, else bring it up to date without discarding work.
3. If `mergedPullRequest` names a pull request, restart `activeBranch` from `origin/main` (only now that it has merged) and push it with `--force-with-lease`. If that push is refused, merge that pull request's squashed head into the branch instead, which adds nothing to the next diff.

Never push with a plain `--force`. Stop only processes you started yourself, never by name.

Output `event` = `branchReady` and `branchHead` = the commit `activeBranch` now points at.

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the branch is ready for the issue and no open pull request is on it.
