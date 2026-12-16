# The process

- Landing order: repositories by layer (docs/projects.md), lowest first; inside a repository bugs
  before features, an issue before the ones building on it, then by number.
- Every change lands through a pull request that passed the merge gate (merging.md).
- Every fix or feature adds a changeset: `.changeset/<short-name>.md` with front matter
  `---\n"<package>": patch|minor\n---` and one line saying what changed.
- Release: after the lane's issues merged, the version pull request ("version packages", opened by
  `host version-pr`) goes through the gate, is merged, and the `publish` job publishes from the
  merge commit. Confirm every version with `npm view`.
