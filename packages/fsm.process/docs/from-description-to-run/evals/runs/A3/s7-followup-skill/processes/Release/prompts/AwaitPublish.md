The version pull request of `repo` is merged as `mergeCommit`. Wait for the `publish` job on that commit (`mechanics` says which workflow runs it): find its run with `gh run list -R <repo> --commit <mergeCommit>` and wait in the background, in an until-loop with a long timeout. Then ask npm for each package of `packages`: `npm view <package>@<version> version`. A green job is no proof that npm serves the version: after one, give npm a few minutes before you conclude. A failed job published nothing: ask npm once and do not wait.

Change nothing: no re-run, no publish by hand.

Return `event`:

- `served`: `served`, what `npm view` returned for every package, `{ name, version }`.
- `noTrustedPublisher`: the job got a 404 publishing a package npm already serves, so npm has no trusted publisher for this repository. Return `detail`: the package and the 404 line of the job's log (`gh run view <id> -R <repo> --log-failed`), and which other packages the job held back.
- `publishFailed`: the versions are not on npm for another reason. Return `detail`: what the job or npm said.
