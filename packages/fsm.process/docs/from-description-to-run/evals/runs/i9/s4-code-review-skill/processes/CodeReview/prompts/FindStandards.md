Search the repository at `repo` for every file that documents how code should be written (coding standards, contribution rules, style guides, lint or architecture rules written for people). When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list. Do not list specs, READMEs that say nothing about writing code, or tool config files.

Return the variable `standards`: one path per line, relative to the repository root (no leading `/`), or the single word `none` when the repository documents nothing.

If `repo` does not exist or is not a git repository, return nothing: write no output at all.
