Wait for the `publish` job on the merge commit.

Read with `read_data`: `repository`, `versionMergeCommit`, `packages`.

Use a background bash until-loop on the job, with a long timeout (a foreground poller hits the 10-minute limit). After a re-run, wait for the new run. Re-run nothing here.

Outputs:
- `publishConclusion` = `success` or `failure`
- `publishError` = the failed job's name and error, `""` on success
- `notFoundPackages` = the packages of `packages` whose publish got a 404 although they exist on npm, `[]` when none
- `event` = `publishConcluded`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the publish job has a conclusion and, when it failed, its error is recorded.
