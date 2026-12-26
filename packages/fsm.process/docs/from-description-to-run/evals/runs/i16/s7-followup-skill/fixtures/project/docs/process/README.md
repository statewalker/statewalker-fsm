# The process

Every change follows one path: issue → claim → tests first → pull request → the gate → merge → release → hand off.

## Landing order

Repositories land in the order of their layer in `docs/projects.md`: lower layers merge and release first, so a higher layer builds on released versions.

## Release

Each repository releases with changesets: merges to `main` open or update its "Version Packages" pull request. Merging that pull request runs the `publish` job of its release workflow on the merge commit, which publishes to npm through the repository's npm trusted publisher. A release is done when `npm view <package>@<version> version` shows every new version.
