Confirm the release of `current`, merged as `mergeCommit`.

1. Wait for the `publish` job on `mergeCommit` (the repository's release mechanics are in `repositories`)
   with a background until-loop, for at most `waitLimit`. A foreground poller hits the 10-minute limit.
2. CI flake: re-run only the failed jobs and file the flake in the project's tracker, after a duplicate
   check. Never push an empty commit. When the same flake fails on `main` and skips a deploy, raise it on
   its issue.
3. Run `npm view <name>@<version> version` for every package of `current.packages`, whatever the job says.
   A green job is not proof that npm serves the versions.
4. A publish answering 404 for a package that already exists means npm has no trusted publisher for this
   repository. No code change is needed; do not attempt one.

A problem outside this release becomes a new issue in the project's own tracker, after a duplicate check.
Stop only processes you started yourself, never by name.

Return:

- `event`: `confirmed` when `npm view` serves every version; `publisherMissing` when the job failed with
  that 404; otherwise `unconfirmed` (the job failed for another reason, the wait ran out, or npm does not
  serve a version).
- `served`: the versions `npm view` serves, each as `name@version`.
- `untrusted`: the existing packages whose publish answered 404, else `[]`.
- `releaseEvidence`: the publish job's run URL, how it ended and what `npm view` answered.
- `filed`: the issues you filed, each as `owner/repo#n`, else `[]`.
