Explore the code base at `codebase` to understand the current state of the code that the work in `work.md` touches. Only read it: change nothing there.

Look for the project's domain glossary (often `CONTEXT.md` or a glossary under `docs/`), for the ADRs in the area the work touches (often `docs/adr/`), and for opportunities to prefactor the code so that the implementation becomes easier: "Make the change easy, then make the easy change."

Write `codebase.md` with these sections, `None found.` in one with nothing to say:

- `## Current state`: what exists today in the area, the layers a change passes through (schema, API, UI, tests, or this project's own), and how many places a mechanical change would touch.
- `## Glossary`: the project's terms for the things the work names, and the words it avoids.
- `## Decisions`: each ADR in the area, and what it asks of the work.
- `## Prefactoring`: each opportunity, and what it makes easier.

Return the variable `event`: `codeExplored`.
