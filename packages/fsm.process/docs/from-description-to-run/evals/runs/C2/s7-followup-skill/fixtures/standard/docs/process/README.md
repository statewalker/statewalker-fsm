# The standard process

- **Landing order.** Lower layers merge and release first (layers: `docs/projects.md`).
- **Register** a clone by adding a line `<repo> <folder>` to `checkouts.txt` beside it.
- **Release.** Merges collect in a "version packages" pull request; merging it runs the `publish` job.
