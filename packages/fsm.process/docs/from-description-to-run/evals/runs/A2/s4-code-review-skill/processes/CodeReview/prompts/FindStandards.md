Search the git repository at the path in the `repo` variable for every file that documents how its code
should be written: coding standards, contribution guides, style guides, architecture decisions that bind
new code, instructions for coding agents. Search the whole repository, not only its root
(`git -C '<repo>' ls-files`), and open a candidate before listing it. Only read: change nothing.

A file documents how code should be written when it states a rule for the people who write it. Source
code, product documents, specs of a feature and the configuration of a formatter or linter do not.

Return the variables:

- `standards`: one entry per file: `path`, relative to the repository's root, and `covers`, a few words on
  the rules it holds. An empty list when the repository documents nothing.
- `named`: exactly two entries, `name` = `CODING_STANDARDS.md` and `name` = `CONTRIBUTING.md`, each with
  `paths`, the paths of the files of that name in the repository (`[]` when it has none). Every one of
  these paths must also be in `standards`, written the same way.
- `event`: `standardsListed`.
