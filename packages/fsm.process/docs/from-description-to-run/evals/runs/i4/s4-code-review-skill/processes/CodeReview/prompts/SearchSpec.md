Find the spec the change was made for. The repository is at `repo`; the commits under review are
in `pin.commits`. Look in this order and stop at the first source that gives a spec:

1. **Issue references in the commit messages** (`#123`, `Closes #45`, GitLab `!67`). Fetch each
   referenced issue the way the tracker doc at `tracker` says (read that file first). If `tracker` is
   not given, skip this source. An issue that does not exist is not a spec.
2. **The path the user passed**: `specPath`, relative to the repository, when given and the file exists.
3. **A spec file under `docs/`, `specs/` or `.scratch/`** of the repository whose name matches the branch
   name (`git -C <repo> rev-parse --abbrev-ref HEAD`; match the last part, `feature/export-csv` →
   `export-csv`) or the feature the commits describe.

When a spec is found: write its text, unchanged, to `spec.md`; set `specSearch` = `{ "found": true,
"source": "<issue #12 | the path>" }` and `spec` = `{ "source": "<the same>" }`.
When none is found: set `specSearch` = `{ "found": false, "source": "none" }`, write no file and leave
`spec` unset.

Do not change the repository. When done: `specSearch` is set (and `spec.md` exists when found).
