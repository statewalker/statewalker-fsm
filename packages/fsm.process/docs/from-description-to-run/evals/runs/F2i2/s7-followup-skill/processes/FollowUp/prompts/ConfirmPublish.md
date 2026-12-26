The version pull request `relPr` of `relRepo` is merged as `versionMergeSha`. Find out whether npm serves what it releases.

1. Wait for the `publish` job on that commit in `relRepo` (`gh run list -R <relRepo> --commit <sha>`), with a background bash until-loop.
2. Run `npm view <package> versions` for each package the version pull request bumps. A green job is not proof that npm serves the versions; when a version is missing after a green job, look again for a few minutes.
3. When the job failed:
   - a 404 for a package that already exists means npm has no trusted publisher for this repository: change no code, re-run nothing, name each such package in `untrusted`; the packages depending on it were held back too;
   - a failure that looks transient: re-run only the failed jobs, once, and file the flake in the project's tracker. When the same flake fails on `main` and skips a deploy, raise it on its issue.

Return `publishJob` (the job's last conclusion), `versions` (every package version of the release, `served` as npm view shows it), `untrusted`, `evidence`, and `event`: `published` when the job succeeded and every version is served, `notTrusted` for the 404 above, else `unconfirmed`.
