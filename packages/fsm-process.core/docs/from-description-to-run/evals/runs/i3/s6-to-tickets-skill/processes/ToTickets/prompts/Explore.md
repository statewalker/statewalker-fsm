The codebase is at the path in `repo` (outside your working folder: use `Read` and Bash `ls`, `grep`,
`git log` there, read-only). Read `context.md` to know which area the work touches.

Write `notes.md` with three sections:
- **Glossary**: the domain terms the project uses for this area (from a glossary, CONTEXT or README),
  so ticket titles use the project's vocabulary.
- **ADRs**: the decision records in the area you are touching, one line each with what they require.
- **Prefactors**: changes that would make the implementation easier ("make the change easy, then make
  the easy change"), each one a candidate first ticket.

When `repo` cannot be read, stop and report the failure: exploring is optional, so the run goes on
without `notes.md`.
