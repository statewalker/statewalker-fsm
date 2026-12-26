Search the git repository at `repo` for every file that documents how code should be written: coding standards, contribution guides, style guides, architecture or convention notes, instructions for coding agents that hold such rules. Search the whole repository by name, then by content; open a candidate when its name does not settle it. Only read.

Configuration that a tool enforces by itself (a linter's or a formatter's) does not document a standard: leave it out.

Return the variables:

- `mandatory`: the path of every `CODING_STANDARDS.md` and `CONTRIBUTING.md` that exists, in any folder of the repository; `[]` when there is none. These are always on the list;
- `standardsFiles`: the paths of all the files found, those of `mandatory` included, relative to `repo`; `[]` when the repository documents nothing;
- `event`: `standardsListed`, also for an empty list.

If `repo` cannot be read, submit nothing and say why.
