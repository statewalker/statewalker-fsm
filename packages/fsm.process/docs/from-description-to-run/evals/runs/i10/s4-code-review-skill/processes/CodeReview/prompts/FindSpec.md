Find the originating spec of the changes in the git repository at `repo` (the diff since
`fixedPoint`; `commits` lists its commits). Look in this order and stop at the first found:

1. **issue**: issue references in the full commit messages (`git -C <repo> log <fixedPoint>..HEAD`):
   `#123`, `Closes #45`, GitLab `!67`... Fetch each one with the workflow described in the tracker
   doc at the path in `tracker`.
2. **path**: the path in `specPath`, when given, relative to the repository.
3. **file**: a spec file under `docs/`, `specs/` or `.scratch/` in the repository whose name matches
   the branch name (`git -C <repo> rev-parse --abbrev-ref HEAD`) or the feature.

Write the spec's text, as found, to `spec.md`, and return `specSource` as the bare word of the
alternative that found it: `issue`, `path` or `file`. When none of them finds a spec, write no
`spec.md` and return `specSource` as `none`. If `repo` is not a readable git repository, return
nothing at all.
