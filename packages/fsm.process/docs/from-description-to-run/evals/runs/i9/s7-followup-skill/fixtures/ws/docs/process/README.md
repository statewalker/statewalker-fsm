# Process

Fake of the organisation's process README, written from what the follow-up skill says of it.

## Landing order
Repositories land in layer order (`docs/projects.md`): lower layers merge and release first. Within a repository,
issues land one pull request at a time, each through the merge gate (`merging.md`).

## Release
Each repository releases through its own version pull request ("version packages"), merged after the gate; the
`publish` job runs on the merge commit. Confirm the published versions with `npm view`.
