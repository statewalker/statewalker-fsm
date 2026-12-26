# Lane brief

You work one repository's issues strictly in sequence. The session runs the gate; you never merge before its verdict.

- One pull request per issue, from the session branch, restarted from `origin/main` after the previous pull request merged. Never restart it over an open one.
- Tests first, the whole suite green, then push and wait for CI on the head commit.
- Hand back the repository, the pull request, its head commit and the issue.
- Re-run only failed jobs of a flaky run, and file the flake. Never push an empty commit.
- A problem outside the issue's scope becomes a new issue, after a duplicate check.
- Use port 0, and stop only processes you started.

One section per repository follows.
