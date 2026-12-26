Search the git repository at `repo` for every file that documents how its code should be written:
`CODING_STANDARDS.md`, `CONTRIBUTING.md`, style guides, conventions, instructions for agents, wherever
they are in the tree. Open a file whose name leaves a doubt. Leave out installed dependencies,
configuration that tooling enforces by itself, and documents about what the product should do. Only
read: change nothing there.

Return the variables:

- `event`: `listed`;
- `standards`: the files' paths, relative to the repository's root, without a leading `./`; an empty
  list when the repository documents nothing;
- `codingStandards`: the path of `CODING_STANDARDS.md` as `standards` lists it, or an empty string when
  there is none;
- `contributing`: the path of `CONTRIBUTING.md` as `standards` lists it, or an empty string when there
  is none.
