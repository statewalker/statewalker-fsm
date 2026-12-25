# The standard procedure

Landing order: lower layers (docs/projects.md) merge and release before the layers above them. Within a repository, one pull request per issue, merged in the lane's order.

Release: every repository releases with changesets. After its last merge, the repository's release workflow opens a "version packages" pull request; merging it runs the `publish` job, which publishes to npm through npm trusted publishing.
