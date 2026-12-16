Find the spec this change was made from. Work in the git repository at the absolute path in `repo`.
Search in this order and stop at the first that gives a spec:

1. **Issue references** in the commit messages in `commits` (`#123`, `Closes #45`, GitLab `!67`, …). Fetch the
   issue through the workflow described in the tracker doc at the path in `tracker` (read that doc first).
   A referenced issue that the tracker does not have gives nothing. Found: `specSource` = `issue`,
   `specRef` = the reference (`#12`).
2. **A path the user passed**: `specPath`, relative to the repository, when it is set. Found when the file
   exists and is not empty: `specSource` = `path`, `specRef` = the path.
3. **A spec file** under `docs/`, `specs/` or `.scratch/` in the repository (only these three folders) whose
   name matches the current branch name or the feature the commits describe. Found: `specSource` = `file`,
   `specRef` = its repo-relative path.

When found, copy the spec's text, unchanged, into `spec.md`. When none of the three gives a spec, set
`specSource` to `none` and write no `spec.md`. If `repo` does not exist or is not a git repository, write no
output at all.

When done: `specSource` is `issue`, `path`, `file` or `none`; when it is not `none`, `spec.md` and `specRef` exist.
