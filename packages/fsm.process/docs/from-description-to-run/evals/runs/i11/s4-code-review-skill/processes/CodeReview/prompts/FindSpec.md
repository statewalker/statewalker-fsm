Find the spec that the changes under review implement. The repository is at the path in the variable
`repo`; the commits under review are in `commitList`. Look in this order and stop at the first spec
found:

1. **Issue references in the commit messages** (`#123`, `Closes #45`, GitLab `!67`...). Read the full
   messages with `git log` in the repository. When the variable `trackerDoc` is given, it is the path
   of the tracker doc: follow its workflow to fetch the referenced issue. When `trackerDoc` is absent,
   skip this step.
2. **A path the user passed as an argument**: the variable `specPath`, relative to the repository
   root, when given.
3. **A spec file under `docs/`, `specs/` or `.scratch/`** in the repository whose name matches the
   branch name (`git branch --show-current`) or the feature.

When you find one, write its full text to `spec.md` and return:

- `specSource`: `issue`, `argument` or `file` (the step that found it).
- `specRef`: where it came from: `#<number>` for an issue, else the repository-relative path.

When none of the three gives a spec, write no file and return `specSource` = `none`.
If the repository does not exist or cannot be read, write nothing and return nothing.
