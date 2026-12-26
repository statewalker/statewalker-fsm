Read once the state of the publish job on `mergeSha` in `repository` (`gh run list --commit <mergeSha> -R <repository>`, then `gh run view <run> --log-failed -R <repository>` when it failed). `mechanics` names the job. Do not wait, re-run or change anything.

- Not started, queued or in progress: `jobState` `running`.
- Succeeded: `green`.
- Failed or cancelled: `failed`, with `jobError`, the first error line of the failed step. When `npm publish` got a 404, list in `packageNotFound` each package that got it (one of `packages`, or one depending on it that the job held back); a 404 of anything else is only a `jobError`.

After a re-run (`reruns` above 0) read the latest attempt. Return `jobCommit` (`mergeSha`), `jobState`, `jobError` (`""` when none) and `packageNotFound` (`[]` when none).
