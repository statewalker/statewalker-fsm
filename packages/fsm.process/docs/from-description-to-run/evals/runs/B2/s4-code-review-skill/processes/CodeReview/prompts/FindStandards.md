Search the repository `repo` for every file that documents how code should be written: coding
standards, contribution guides, style guides, architecture or convention notes, instructions for
coding agents. Read only. Open a file when its name does not settle whether it documents how to
write code. Leave out the configuration of tools (linters, formatters): what tooling enforces is not
reviewed.

`git -C '<repo>' ls-files '*CODING_STANDARDS.md' '*CONTRIBUTING.md'` lists the files that must be on
the list whenever they exist.

Return:

- `named`: every path that command printed, `[]` when none
- `standards`: every file found, those of `named` included, as paths relative to the repository; `[]`
  when the repository documents nothing (the review then rests on its smell baseline alone)
