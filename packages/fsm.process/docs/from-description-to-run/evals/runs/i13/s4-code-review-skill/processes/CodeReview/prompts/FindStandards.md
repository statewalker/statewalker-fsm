Search the git repository at the path in `repo` (read it with `git -C <repo> ls-files`, Read, grep; do not change it) for every file that documents how code should be written: coding standards, contributing guides, style guides, lint or architecture rules written for people (`CODING_STANDARDS.md`, `CONTRIBUTING.md`, `STYLE.md`, `docs/…`, `.github/CONTRIBUTING.md`, ADRs on conventions). Skip files that only configure tools.

Return:
- `standardsFiles`: the list of their repository-relative paths. Whenever `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists in the repository, it must be on the list.
- `requiredPresent`: the list of which of `CODING_STANDARDS.md` and `CONTRIBUTING.md` exist in the repository (repository-relative paths; an empty list when neither does).

Return lists as JSON arrays of strings.
