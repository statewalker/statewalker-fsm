Read the input variables with `read_data`. The checkout at `codebase` is to be read only: change nothing in it, run nothing that writes to it.

The work to come is in `reference.md` when it is there, and in `conversation`. Explore the part of the codebase that work touches, then write `codebase.md` with these sections:

- `## Current state`: how the code around the work behaves today, layer by layer (schema, API, UI, tests, or the layers this project has).
- `## Glossary`: the project's domain terms the tickets have to use, from its glossary when it has one.
- `## ADRs`: the architecture decision records of the area touched, and what each binds the work to; "None." when there is none.
- `## Prefactoring`: opportunities to prefactor the code so that the implementation gets easier ("Make the change easy, then make the easy change."); "None." when there is none. For a mechanical change with call sites across the codebase, say how many there are and in which packages or directories.

State only what you read in the code and its documents.

Return `event`: `explored` once `codebase.md` is written; `noCodebase` when the path holds no code or cannot be read, writing nothing.
