# The standard procedure (fake)

- **Landing order**: repositories land by layer (see `docs/projects.md`), the lowest layer first; a higher layer's version pull request is merged only after every lower layer released.
- **Release**: each repository releases through its version pull request ("version packages", opened by changesets on branch `changeset-release/main`). Merging it starts the `publish` job on the merge commit.
- One pull request per issue. The pull request body starts with `Fixes <owner/repo#n>`.
