Explore the codebase in the folder `repo` (use `Bash` with `ls`, `find`, `grep`, and `Read`) to
understand the current state of the code in the area `context.md` describes. Do not change the
codebase.

Look for the project's domain glossary (often `CONTEXT.md` or a glossary file) and its ADRs (often
under `docs/adr/`). Look for opportunities to prefactor the code to make the implementation easier:
"Make the change easy, then make the easy change."

Write `exploration.md` with exactly these sections:

- `## Current state`: what exists today in the area, by module or concept, not by file path;
- `## Glossary`: the domain terms the tickets must use, with their meaning;
- `## ADRs`: each ADR in the area and the constraint it puts on the work (or "None found");
- `## Prefactoring`: each prefactoring opportunity, one per line (or "None").

If the folder `repo` does not exist or cannot be read, write nothing and stop.

When done, `exploration.md` exists with the four sections.
