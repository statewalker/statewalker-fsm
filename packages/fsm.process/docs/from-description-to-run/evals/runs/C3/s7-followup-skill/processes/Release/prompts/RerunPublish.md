The publish job on `mergeSha` failed for the reason in `waitReason`, not a 404.

1. Re-run only the failed jobs of that run: `gh run rerun <run> --failed -R <repository>`. Never push an empty commit.
2. File the flake in the project's own tracker, after a duplicate check; when an issue for it exists, comment the run's link on it instead. If the same flake fails on `main` and skips a deploy, say so there.

Return `rerunCommit` (`mergeSha`) and `flakeIssue` (`owner/repo#n`). When you are sent back, read the run and the tracker for the record; never re-run or file twice.
