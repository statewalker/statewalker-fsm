Search the git repository at `repo` for every file that documents how code should be written:
`CODING_STANDARDS.md`, `CONTRIBUTING.md`, style guides, lint or architecture docs, `docs/` pages
about conventions, an `AGENTS.md` or `CLAUDE.md` with coding rules. When `CODING_STANDARDS.md` or
`CONTRIBUTING.md` exists, it must be on the list.

Return `standardsFiles` as a JSON array of the files' paths relative to the repository
(`["CONTRIBUTING.md", "docs/style.md"]`), `[]` when the repository documents nothing. List only
files that document standards: a spec or a design note about a feature is not one. If `repo` is
not a readable git repository, return nothing at all.
