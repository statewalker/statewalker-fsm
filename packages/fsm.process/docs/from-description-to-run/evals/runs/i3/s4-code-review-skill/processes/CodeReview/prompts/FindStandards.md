Search the git repository at `repo` for every file that documents how code should be written: coding
standards, contribution guides, style guides, architecture or convention docs, lint or formatter
configuration that states rules (`CODING_STANDARDS.md`, `CONTRIBUTING.md`, `docs/**`, `STYLE*.md`,
`AGENTS.md`, `CLAUDE.md`, `.editorconfig`…). `CODING_STANDARDS.md` and `CONTRIBUTING.md` must be on the
list whenever they exist, wherever they are.

Set `standards` to the paths found, relative to the repository, one per line (an empty string when there
are none). Write `standards.md` with one line per file: its path and what it governs; note which rules
are enforced by tooling (the reviews skip those).

If `repo` is not a readable git repository, return no outputs: the step fails.

When done: `standards` is set and `standards.md` exists.
