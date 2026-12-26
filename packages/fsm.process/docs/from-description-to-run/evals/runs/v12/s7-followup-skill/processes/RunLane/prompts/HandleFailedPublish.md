The publish job failed, and not with a 404 for an existing package. Tell a flake from another cause.

Read with `read_data`: `repository`, `pullRequest`, `versionMergeCommit`, `publishError`, `publishRuns` (runs of the job so far, the first included), `maxCheckRounds`. Read the job's log.

- **Flake**, and `publishRuns` is below `maxCheckRounds`: re-run only the failed jobs and file the flake in the project's tracker (search for it first; if the same flake fails on `main` and skips a deploy, raise it on its issue). Never push an empty commit. Output `event` = `publishRerun`, `publishFlakeFiled` = the flake's issue references.
- **Any other cause**, or a job that failed `maxCheckRounds` times: comment on the version pull request, starting with `Waiting on human:`, naming the failed job and its error and the steps to take. Change no code. Output `event` = `releaseWaitingOnHuman`, `publishComment` = the comment's text.

## How the previous visit ended
If you were sent back, change only what the reason names; re-run no job twice for one visit.

Done when the flake is re-run and filed, or the comment naming the job and its error is posted.
