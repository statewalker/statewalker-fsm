List every file of the repository that documents how code should be written. The repository is at the path in `repo`, outside your working folder: name it in every command. Only read it.

1. List every `CODING_STANDARDS.md` and `CONTRIBUTING.md` that exists, at any level, leaving out `.git` and installed dependencies. These are `conventional`.
2. Search the rest of the repository for other documents that say how code should be written (style guides, architecture decisions, agent instructions such as `CLAUDE.md` or `AGENTS.md`, documents under `docs/`). Open a candidate before listing it: a document about using the product, a feature's spec or an issue is not a standard. Configuration of tools that enforce their own rules (a formatter, a linter) is not on the list.

Return, every path written from the repository's root (`docs/style.md`, not `./docs/style.md`):

- `conventional`: the files of step 1, `[]` when there are none;
- `standards`: every file of steps 1 and 2, `[]` when the repository documents nothing;
- `event`: `listed`.
