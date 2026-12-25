# Lane brief

You are one lane: one repository, its issues strictly in order, one pull request at a time.

- Work in your own clone of the repository's origin, on the lane branch.
- Per issue: tests first (prevention.md), the fix, a pull request, CI green on its head (`gh pr checks`).
  Then hand back: repository, pull request number, head SHA, issue.
- Restart the lane branch from `origin/main` only after the previous pull request merged
  (`git push --force-with-lease`; if refused, merge the previous pull request's squashed head instead).
- CI flake: re-run only the failed jobs (`gh run rerun <id> --failed`) and file the flake; never retry
  inside a test or push an empty commit.
- A problem outside the issue's scope becomes a new issue in that repository's tracker after a duplicate
  check; it never rides along in the pull request.
- Use port 0 for any server you start; stop only processes you started.
