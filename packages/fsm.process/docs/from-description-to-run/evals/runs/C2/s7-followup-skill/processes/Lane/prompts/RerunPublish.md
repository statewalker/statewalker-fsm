The publish run on `mergeCommit` of `repo` failed in a way that looks like a flake.

Re-run only its failed jobs (`gh run rerun <run> --failed -R <repo>`), once. Then file the flake in the project's tracker with the run's URL and the error, after a search for an issue that already holds it: comment there instead when there is one. If the flake also skipped a deploy on `main`, say so on that issue.

Return `flakeIssue`: that issue, `owner/repo#n`.
