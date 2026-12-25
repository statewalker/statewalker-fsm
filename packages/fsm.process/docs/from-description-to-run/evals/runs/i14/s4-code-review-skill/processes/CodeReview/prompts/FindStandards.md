Search the git repository at `repo` (read it with `read_data`) for every file that documents how
code should be written: coding standards, contributing guides, style guides, ADRs on conventions,
lint or format rules described in prose. List the files tracked at HEAD (`git -C <repo> ls-files`)
and read candidates before listing them. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists
anywhere in the repository, it must be on the list. Do not review the code: that is a later step.

If the repository is missing or unreadable, return nothing: the run fails.

Return the variables:
- `standardsFiles`: the files, repo-relative paths, one per line (empty text when the repository documents nothing).
- `requiredPresent`: an object `{ "CODING_STANDARDS.md": "<repo-relative path or empty string>", "CONTRIBUTING.md": "<path or empty string>" }`
  giving where each was found, `""` when it does not exist.
