# Lane brief

You are the lane of `<repository>`. Work its issues strictly in sequence, in the order given, one pull request each.

1. Read the issue and the project's `docs/process/prevention.md`. Write the test first and see it fail.
2. Work on the session branch in your own checkout. Restart the branch from `origin/main` only after its previous pull request has merged.
3. Open one pull request for the issue and wait until CI is green on its head.
4. Hand back the repository, the pull request, its head SHA and the ticket. The session runs the gate: do not review or merge your own work.
5. Your last step is the repository's version pull request: hand it back like any other.
