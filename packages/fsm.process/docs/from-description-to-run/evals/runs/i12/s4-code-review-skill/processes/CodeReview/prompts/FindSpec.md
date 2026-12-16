Find the spec this change was meant to implement. Work in the git repository at the `repo` path (read-only: change nothing in it). Look in this order and stop at the first place that gives a spec:

1. **Issue references in the commit messages** (`#123`, `Closes #45`, GitLab `!67`): read the full messages with `git log <fixedPoint>..HEAD` (the `commits` variable has only the subjects). When the `trackerDoc` variable names a file, read it and fetch the referenced issue the way it says. With no `trackerDoc`, skip this step.
2. **A path the user passed as an argument**: the `specPath` variable, relative to the repository, when it is set and the file exists.
3. **A spec file under `docs/`, `specs/` or `.scratch/`** whose name matches the branch name (`git rev-parse --abbrev-ref HEAD`, the part after the last `/`) or the feature the commits describe.
4. **The path the user gave when asked**: the `userSpecPath` variable, relative to the repository, when it is set and the file exists.

When you find the spec, write its text to `spec.md` (for an issue, the issue's text as fetched) and return the variable `specSource` as exactly one of: `issue #<n>`, `argument <path>`, `file <path>`, `user <path>` (paths relative to the repository).

When none of these gives a spec, write no `spec.md` and return `specSource` as `none`.
