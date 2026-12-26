Search the repository in the folder `repo` for every file that documents how code should be written:
coding standards, contribution guides, style guides, architecture or convention notes, instructions
for coding agents. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.
Change nothing in the repository. A file that only configures a tool (a linter, a formatter)
documents nothing to a reader: leave it out. If `repo` cannot be read, return no `event`: say so
and stop.

Return the variables:

- `event`: `standardsListed`, also when the repository documents nothing.
- `standardsSources`: the list of the files, each as its path relative to `repo`; `[]` when there
  are none.
- `namedFiles`: every file named `CODING_STANDARDS.md` or `CONTRIBUTING.md` that exists in the
  repository, in any folder, each as its path relative to `repo`; `[]` when there are none.
