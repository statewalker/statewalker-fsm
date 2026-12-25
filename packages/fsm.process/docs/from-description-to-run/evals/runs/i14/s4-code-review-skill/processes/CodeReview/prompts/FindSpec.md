You look for the originating spec of the changes under review, in the git repository at `repo`
(read the inputs with `read_data`). Look in this order and stop at the first place that gives one:

1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`): read the full
   messages (`git -C <repo> log <the commits in commitList> --format=%B`), and fetch each referenced
   issue the way the tracker doc at the path in `tracker` says. With no `tracker`, skip this place.
2. The path in `specPath`, when given (relative paths are relative to the repository).
3. A spec file under `docs/`, `specs/` or `.scratch/` in the repository whose name matches the
   branch name (`git -C <repo> rev-parse --abbrev-ref HEAD`, without a `feature/`-style prefix) or the feature.
4. The place in `specHint`, when given: where the user said the spec is (a path, absolute or
   relative to the repository).

Only state what these places hold; do not write a spec yourself. If none of them gives a spec,
write no `spec.md` and return `specKind` `none`. If the repository is missing or unreadable,
return nothing: the run fails.

When found, write the spec's contents, as fetched or read, to `spec.md` (read `spec.md` first if
it exists, before rewriting it), and return the variables:
- `specKind`: exactly `issue`, `path` (from `specPath` or `specHint`), `file` (found under docs/, specs/ or .scratch/) or `none`.
- `specRef`: the issue reference (`#12`) or the file's path.
