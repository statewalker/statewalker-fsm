Search the git repository `repo` (an absolute path outside your folder; only read it) for every file that documents how code should be written in it: coding standards, contribution guides, style guides, architecture or convention notes, instructions for coding agents, wherever they are. List the tracked files with `git -C <repo> ls-files` and open those whose name leaves a doubt. A file that says nothing on how code should be written (a product description, a changelog, a tool's configuration) is not one of them, except `CODING_STANDARDS.md` and `CONTRIBUTING.md`, which are always on the list when they exist.

Return the variables:

- `standards`: the paths, relative to `repo`, as `git ls-files` prints them; `[]` when the repository documents nothing;
- `named`: exactly two entries, `{ "name": "CODING_STANDARDS.md", "paths": […] }` and `{ "name": "CONTRIBUTING.md", "paths": […] }`, each with every path where a file of that name is, `[]` when there is none.
