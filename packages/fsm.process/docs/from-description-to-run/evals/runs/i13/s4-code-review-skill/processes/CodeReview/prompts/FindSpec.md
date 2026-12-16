Find the spec the changes under review were made for. The repository is at the path in `repo` (read it with `git -C <repo> …` and Read; do not change it); the commits under review are in `commitList`. Look in this order and stop at the first place that gives a spec:

1. **Issue references in the commit messages** (`#123`, `Closes #45`, `(#12)`, GitLab `!67`, …). Read the full messages (`git -C <repo> log --format=%B` over the commits listed). Only when the `tracker` variable is set: read the tracker doc at that path and fetch each referenced issue the way it describes. Source `issue`, `specRef` the reference (`#12`).
2. **A path the user passed**: the `specPath` variable, when set and readable. Source `path`, `specRef` that path.
3. **A spec file in the repository** under `docs/`, `specs/` or `.scratch/` whose name matches the branch name (`git -C <repo> rev-parse --abbrev-ref HEAD`, the part after any `feature/`) or the feature named in `request`. Source `file`, `specRef` its repository-relative path.
4. **The place the user named**: the `specHint` variable, when set (a path to read). Source `asked`, `specRef` that path.

When a place gives a spec, read it first if `spec.md` already exists, then write its full text to `spec.md` unchanged, and return `specSource` and `specRef`. When an issue is found, the spec is the issue's text. When nothing is found, return `specSource` `none` and write nothing: the user will be asked.

Return `specSource` as one bare word: `issue`, `path`, `file`, `asked` or `none`.
