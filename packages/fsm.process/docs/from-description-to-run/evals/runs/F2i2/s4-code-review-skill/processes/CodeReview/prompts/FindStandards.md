Read the variable `repo` and search that whole repository (its tracked files: `git -C "<repo>" ls-files`) for every file that documents how code should be written: coding standards, contribution guides, style guides, architecture or convention notes, instructions to coding agents. Open a candidate before listing it. Change nothing in the repository.

Leave out files that only configure a tool (a linter's or formatter's settings), and documents about something else (a spec, a changelog).

Return:

- `standards`: one `{ path, about }` per file, the path relative to the repository; an empty list when the repository documents nothing.
- `namedFiles`: the paths of every `CODING_STANDARDS.md` and `CONTRIBUTING.md` in the repository, written as in `standards`; an empty list when there is none. Each of them must also be in `standards`.
- `event`: `listed`.

When `repo` cannot be read, return nothing.
