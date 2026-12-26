Read the variable `repo` with `read_data`. Search that repository for every file that documents how code should be written: coding standards, contribution guides, style guides, conventions, agent instructions with rules on code. Look at the contents of a candidate before listing it. Only read: change nothing. Leave out dependencies and generated folders.

When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.

Return the variables:

- `event`: `standardsListed`, also when the repository documents nothing.
- `named`: the absolute path of every file called `CODING_STANDARDS.md` or `CONTRIBUTING.md`; `[]` when there is none.
- `standards`: the absolute path of every file found, those of `named` included; `[]` when there is none.

When `repo` cannot be read, submit nothing.
