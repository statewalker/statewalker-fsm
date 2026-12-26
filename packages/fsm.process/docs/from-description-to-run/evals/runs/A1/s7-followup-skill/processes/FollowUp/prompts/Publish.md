Release the repository `release.repo`: its version pull request `release.version.pr` passed the gate.

1. Post `gate.record` as a comment on the pull request, unless it is there already.
2. Merge it at the gated commit only: `gh pr merge <pr> -R <repo> --squash --match-head-commit <gate.sha>`. When it is already merged, go on. When the merge is refused, stop: `unserved`.
3. Wait for the `publish` job on the merge commit, in one shell until-loop with a long timeout (`gh run list -R <repo> --commit <merge commit>`), run in the background if your shell stops long commands.
4. Confirm each version of `release.version.packages` with `npm view <package>@<version> version`. A green job is not proof that npm serves the versions; allow npm a minute to catch up.
5. When the job failed, read its log. A flaky job: re-run only the failed jobs, and file the flake in the repository's tracker; if the same flake skips a deploy, raise it on its issue. Push nothing.

A 404 on publishing a package that already exists on npm means npm has no trusted publisher for this repository; the job then holds back that package's dependents too. No code change is needed: that is `untrusted`.

Return the variables:

- `event`: `released` when every version is served; `untrusted` when an existing package got that 404; `unserved` when anything else stopped the release.
- `published`: `{ repo, mergeSha, job, versions, steps }`: `mergeSha` the 40-character merge commit, or `""`; `job` `success`, `failure` or `none`; `versions` one entry per package of `release.version.packages`, `{ package, version, served, error }`, `error` npm's own line or `""`; `steps`, with `unserved`, what stopped the release and exactly what the human must do, else `""`.
