Read `context.md`, then explore the codebase in the folder `repository` (read it with `read_data`) to understand the current state of the code the work touches. Only read: change nothing there.

Write `codebase.md` (read it first if it exists), with these headings:

- `## Current state`: how the area works today, layer by layer (schema, API, UI, tests, or this project's own layers), and how widely each symbol or column the work changes is used, per package or directory.
- `## Glossary`: the project's own domain terms for this area, from its glossary when it has one, with their meaning.
- `## ADRs`: each architecture decision record in the area being touched, and what it demands.
- `## Prefactoring`: opportunities to prefactor the code so the implementation becomes easier ("Make the change easy, then make the easy change").

Write "None found" under a heading with nothing to report. If `repository` cannot be read, write nothing.

Return the event `explored`.
