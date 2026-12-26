Search the repository `repo` for every file that documents how code should be written there: coding
standards, contribution guides, style guides, conventions for agents (`CLAUDE.md`, `AGENTS.md`),
architecture decisions that bind the code. Look in every folder, not only at the top. Read a file when
its name does not settle whether it is one. Only read: change nothing in the repository.

A tool's configuration (a linter's, a formatter's) is not such a file: the tool enforces it.

Return:

- `event`: `listed`.
- `conventional`: the path of every file of the repository named `CODING_STANDARDS.md` or
  `CONTRIBUTING.md`; an empty list when there is none.
- `standards`: the paths of all the files that document how code should be written, those of
  `conventional` included. An empty list when the repository documents nothing.

Paths are relative to `repo` (`docs/style.md`), dependencies' folders (`node_modules`) left out.
