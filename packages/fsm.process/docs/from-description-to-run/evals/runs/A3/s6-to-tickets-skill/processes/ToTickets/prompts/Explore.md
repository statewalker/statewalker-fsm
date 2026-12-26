Explore the codebase at the path in `repo`, to prepare breaking the work in `request` (and in `source.md`, when it is there) into tickets. Only read it: change nothing there.

Write `codebase.md` with four sections:

- `## Current state`: how the code the request touches works today, layer by layer (schema, API, UI, tests: those the project has), and how widely what must change is used.
- `## Vocabulary`: the terms of the project's domain glossary that the tickets should use, with their meaning. Look for a glossary file (`CONTEXT.md`, a glossary under `docs/`); without one, the terms the code uses.
- `## Decisions`: the architecture decision records (ADRs) that bind the area touched, each with what it demands.
- `## Prefactoring`: opportunities to change the code first so that the implementation becomes easy: "make the change easy, then make the easy change".

Write "None." in a section with nothing to say. Write only what you found in the code and its documents.

Return the variable `event`: `explored` once `codebase.md` is written; `noCodebase`, with no `codebase.md`, when `repo` does not exist or holds no code.
