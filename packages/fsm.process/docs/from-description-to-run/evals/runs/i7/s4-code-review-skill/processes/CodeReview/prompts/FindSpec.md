Find the originating spec of the changes in the git repository at `repo`. Look in this order and stop at the first that gives a spec:

1. **Issue references in the commit messages** (`commits`): `#123`, `Closes #45`, GitLab `!67`, and the like. Fetch each referenced issue the way the tracker doc at `tracker` describes. Use the issue(s) found: `specSource` = `issue`, `specRef` = the reference(s), for instance `#12`.
2. **A path the user passed** (`specPath`, relative to `repo`), when given and the file exists: `specSource` = `path`, `specRef` = that path.
3. **A spec file under `docs/`, `specs/` or `.scratch/`** of the repository whose name matches the branch name (`branch`) or the feature the commits describe: `specSource` = `file`, `specRef` = its path in the repository.

When one of them gives a spec, write its full text (the issue's body, or the file's content, unchanged) to `spec.md`. When none does, return `specSource` = `none` and write no `spec.md`.

Always return `searchedRound` = the value of `specRound` (1 when `specRound` is not given).

If the repository or the tracker doc cannot be read at all, return nothing at all.
