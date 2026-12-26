# The standard procedure (fake)

Landing order: repositories land and release by layer, lower layers first (`docs/projects.md`). Within a repository, one pull request at a time on the session branch.

Release: each repository uses changesets. After the last pull request merges, the release workflow opens a "Version packages" pull request; merging it runs the `publish` job on the merge commit, which publishes to npm through the repository's npm trusted publisher. A package's first version is published by a human (see the repository's `PUBLISHING.md`).
