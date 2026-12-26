# Process

Landing order: lower layers of docs/projects.md land and release first. Within a repository, pull requests land one at a time.

Release: merging the "version packages" pull request runs the `publish` job on the merge commit.

Clone with `gh repo clone <owner/repo> <folder>`. A clone is registered by adding its path as a line to `.checkouts` in the folder the clones live in.
