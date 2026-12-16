List every file in the git repository at the `repo` path that documents how code should be written: coding standards, contribution guides, style guides, lint or architecture rules written for people (for example `CODING_STANDARDS.md`, `CONTRIBUTING.md`, `docs/style.md`, an ADR on conventions). Search the whole tree (`git ls-files`), nested folders included; skip vendored and generated folders such as `node_modules/`.

Every file named `CODING_STANDARDS.md` or `CONTRIBUTING.md` anywhere in the repository must be on the list.

Return the variables:
- `standardsSources`: a JSON array of the repository-relative paths of the standards documents;
- `requiredPresent`: a JSON array of the repository-relative paths of every `CODING_STANDARDS.md` and `CONTRIBUTING.md` in the repository (`git ls-files | grep -E '(^|/)(CODING_STANDARDS|CONTRIBUTING)\.md$'`), `[]` when there are none.

If the `repo` path is not a git repository, return nothing and say so: the step fails.
