Read the variable `repo` with `read_data`. Search the repository at `repo` (read only; `git -C <repo> ls-files` lists its files) for every file that documents how code should be written: coding standards, contributing guides, style guides, lint or architecture rules written for people. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists at the root, it must be on the list.

Return the variables:
- `standardsFiles`: a JSON array of the repo-relative paths found (`[]` when the repo documents nothing);
- `mandatoryFound`: a JSON array of which of `CODING_STANDARDS.md` and `CONTRIBUTING.md` exist at the root (`[]` when neither does).
