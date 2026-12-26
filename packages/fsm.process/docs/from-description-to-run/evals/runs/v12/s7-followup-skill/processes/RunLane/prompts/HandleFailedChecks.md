Tell a CI flake from a failure of the change.

Read with `read_data`: `repository`, `checkout`, `pullRequest`, `headSha`, `checkRuns`, `checkRounds` (runs of the checks on this head so far, the first included), `ciFixes`, `maxCheckRounds`, `maxCiFixes`. Read the logs of the failed jobs.

- **Flake**, and `checkRounds` is below `maxCheckRounds`: re-run only the failed jobs, and file the flake in the project's tracker (search for it first). If the same flake fails on `main` and skips a deploy, raise it on its issue. Never retry inside a test and never push an empty commit. Output `event` = `flakeRerun`.
- **Failure of the change**, or a job that failed `maxCheckRounds` times on this head (no longer a flake; do not re-run it): change nothing. Output `event` = `changeFailed`.

Outputs:
- `failingChecks` = the names of the failed checks, always
- `failureNote` = what each failure shows and why it is a flake or the change
- `flakeFiled` = the flake's issue references, filed or raised; `[]` for a failure of the change
- `event`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the failure is recorded as a filed flake with only its failed jobs re-run, or as a failure of the change with the failing checks named.
