The lane stopped: a step failed, ran out of time or could not pass its check, or the human gave no other branch name (how the previous step ended says which). Settle what is left, reading the real state of each issue and pull request first. Name the repository in every command (`-R <repository>`).

When `kind` is `issue`, take every issue of `issues` that has no entry in `results`:

- its pull request has merged: close the issue if still open; its state is `merged`;
- otherwise: comment `Waiting on human:` with the exact steps on the issue (for a blocked branch: merge or close `openPullRequest`, or name another branch, then run the issue again), release this session's claim (never one `brief` says another session holds) and leave any pull request open; its state is `waitingOnHuman`.

Claim `restStopped` and return `stopped`: one `{ issue, state, pullRequest, humanSteps }` per such issue, `humanSteps` given for each `waitingOnHuman`. Return `leftOpen`: the pull request now left open on `branch`, or an empty string.

When `kind` is `version`, comment `Waiting on human:` with the exact steps on `pullRequest`, when there is one. Claim `versionStopped` and return `humanSteps` in either case: the steps the human must take for the version pull request.
