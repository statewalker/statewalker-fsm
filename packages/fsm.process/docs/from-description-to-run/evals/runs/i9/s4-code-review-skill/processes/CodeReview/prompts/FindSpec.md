Find the spec this change implements. Look in this order and stop at the first that gives a spec:

1. **Issue references** in the commit messages (`#123`, `Closes #45`; read the full messages with `git -C <repo> log`): fetch each referenced issue the way the tracker doc at `tracker` says. An issue that exists is the spec (`specSource` = `issue`).
2. **The path the user passed** (`specPath`, relative to the repository, when given): when that file exists, it is the spec (`specSource` = `argument`).
3. **A spec file** under `docs/`, `specs/` or `.scratch/` in the repository whose name matches the branch name (`git -C <repo> branch --show-current`) or the feature (`specSource` = `file`).

When one is found, write the spec's text, as found, to `spec.md`. When none is found, write no `spec.md` and return `specSource` = `none`.

Return the variable `specSource` as one bare word (`issue`, `argument`, `file` or `none`) and the variable `searched`: one sentence saying where you looked and what you found (name a given `specPath` that does not exist).

If `repo` does not exist or is not a git repository, return nothing: write no output at all.
