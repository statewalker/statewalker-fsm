Wait for the `publish` job on the commit `mergeCommit` of `repo` (`releaseMechanics` says what the job is called), with a background until-loop on `gh run list -R <repo> --commit <mergeCommit>`, at most `ciWaitMinutes` minutes. When `reruns` is 1 the failed jobs were re-run: judge the new attempt.

Return `publishJob` (its URL), `publishError` (`""` when green), `publishRun` (the value of `reruns`), `heldPackages` and `event`:

- `published`: the job is green.
- `notFound`: npm answered 404 for a package that already exists. npm has no trusted publisher for this repository. `heldPackages` lists that package and every package the job held back because it depends on it.
- `flaked`: the job failed and it looks like a flake (a network error, a runner lost), and `reruns` is 0.
- `publishFailed`: any other failure, a failure after a re-run, or no end within the wait; `publishError` says which.

Except for `notFound`, `heldPackages` lists what the job did not publish, or `[]`. Re-run nothing here.
