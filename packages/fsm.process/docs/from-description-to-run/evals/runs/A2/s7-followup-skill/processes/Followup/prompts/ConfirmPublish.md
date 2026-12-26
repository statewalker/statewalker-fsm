The version pull request in `release` was merged as `versionMerge.commit`. Wait for the `publish` job on that commit, then
check what npm serves.

1. Find the run (`gh run list -R <release.repo> --commit <commit>`) and wait for it with a background bash until-loop with
   a long timeout, never a foreground poll.
2. When the job failed on a CI flake, re-run only the failed jobs (`gh run rerun <id> -R <repo> --failed`), wait again, and
   report the flake in `found`. When the same flake fails on `main` and skips a deploy, also raise it on the flake's issue.
3. Whatever the job says, run `npm view <package>@<version> version` for every package of `release`: a green job is not
   proof that npm serves the version.
4. A 404 in the job for a package that already exists on npm means npm has no trusted publisher for this repository; the
   job then holds back that package's dependents too. Build one `npm trust github …` command per such package, from the
   repository's `PUBLISHING.md` or `ci.yml` (`gh run view <id> -R <repo> --log-failed` shows the error). Do not run it.

Return `publish`: `pullRequest` as in `release`, `job` (`success` or `failure`), `packages` (`name`, `version`, `served`: true
only when `npm view` returned that version), `trustCommands` (empty when none), `detail` (what failed; empty otherwise).
Return `event`: `served` when npm serves every version; `trustMissing` for the 404 of step 4; `notServed` for any other failure.
`found`: one entry per flake (`repo`, `title`, `body`, `kind` `flake`), else empty.
