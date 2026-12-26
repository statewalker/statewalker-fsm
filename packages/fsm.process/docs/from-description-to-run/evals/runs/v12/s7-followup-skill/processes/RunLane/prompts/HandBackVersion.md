Hand back the repository's version pull request ("version packages").

Read with `read_data`: `repository`, `checkout`, `releaseMechanics`, `processReadmeDoc`.

Find the open version pull request the repository's release automation keeps, as `releaseMechanics` and `processReadmeDoc` describe. If the merges of this lane are still being turned into it, wait with a background until-loop until the automation has run on `main`. Do not merge it and do not write it by hand.

- There is one: output `event` = `versionHandedBack`, `versionPullRequest` = its reference, `versionHeadSha` = its head commit.
- There is none (for example, nothing of the repository merged): output `event` = `noVersionPullRequest`.

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the version pull request and its head SHA are named, or the repository is found to have none.
