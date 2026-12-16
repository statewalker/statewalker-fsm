Search the git repository at the path in the variable `repo` for every file that documents how code
should be written in this repository: coding standards, contributing guides, style guides, ADRs about
conventions, linter docs. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists at the repository
root, it must be on the list.

Return:

- `standardsFiles`: every such file, one repository-relative path per line (`none` when there is none).
- `rootDocs`: which of `CODING_STANDARDS.md` and `CONTRIBUTING.md` exist at the repository root, one
  per line (`none` when neither exists).

If the repository does not exist or cannot be read, return nothing.
