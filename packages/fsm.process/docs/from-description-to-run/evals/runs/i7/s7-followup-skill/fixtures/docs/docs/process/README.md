# Process (fake for the eval)
Landing order: lower layers (docs/projects.md) merge and release first. Every pull request passes the merge gate (merging.md) before it merges.
Release: each repository uses changesets. Merged changes make the bot open a "version packages" pull request; merging it runs the `publish` job on the merge commit, which publishes to npm with a trusted publisher. A brand-new package needs a human's first `npm publish` and `npm trust github …` before its first release.
