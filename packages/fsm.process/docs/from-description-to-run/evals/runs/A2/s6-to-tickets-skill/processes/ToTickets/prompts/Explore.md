Explore the repository at `codebase` for the work that `request` and, when it is there, `source.md` describe. Only read the repository: change nothing in it.

Write `codebase.md` for the one who will draft the tickets, with these sections:

- `## Current state`: what the code the work touches does today, layer by layer (schema, API, UI, tests, as the project has them), and how its checks are run.
- `## Glossary`: the project's own domain terms for this area, from its glossary document when it has one, each with its meaning.
- `## ADRs`: the architecture decisions in the area the work touches, each with what it requires.
- `## Prefactoring`: opportunities to change the code first so that the implementation becomes easy ("make the change easy, then make the easy change"), and any mechanical change whose call sites spread across the whole codebase, with how many there are and where.

Write "None found." in a section with nothing to say. Say only what the repository shows.

Return `event`: `explored`. When no repository can be read at `codebase`, leave `codebase.md` unwritten and return `noCodebase`.
