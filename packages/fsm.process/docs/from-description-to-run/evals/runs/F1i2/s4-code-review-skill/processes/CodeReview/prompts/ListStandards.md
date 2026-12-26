Search the git repository at the path in the `repository` variable for every file that documents how
code should be written in it. Read enough of each candidate to know that it does. Change nothing in
the repository.

Look beyond the obvious names: contributor guides, style guides, conventions and agent instruction
files anywhere in the tree count when they say how code should be written. Every
`CODING_STANDARDS.md` and `CONTRIBUTING.md` the repository holds is on the list. Leave out files of
dependencies and generated code.

Return the variable `standards`: the paths of those files, relative to the repository (`[]` when
there is none); the variable `namedFiles`: the paths of every `CODING_STANDARDS.md` and
`CONTRIBUTING.md` found, relative to the repository (`[]` when there is none); and `event`: `listed`.
