Explore the codebase in the folder `codebase`, to understand the current state of the code that the plan
touches. The plan is in `plan`, in `reference.md`, or in both. Only read the codebase: change nothing in it.

Write `codebase.md` with these sections:

- `## Current state`: what exists today in the area of the plan, and the layers a change passes through
  (schema, API, UI, tests, or whatever this project has).
- `## Glossary`: the terms of the project's domain glossary that the tickets must use, each with its meaning.
- `## Decisions`: the ADRs of the area, each with what it binds.
- `## Prefactoring`: opportunities to prefactor the code so that the implementation becomes easier ("Make
  the change easy, then make the easy change"). For one mechanical change that would break call sites
  across the whole codebase, say how many there are and in which packages or directories.

Write "None" under a section with nothing to say.

Return `event`: `contextReady` once `codebase.md` is written, or `noCodebase` when the folder does not
exist or holds no code (then write no file).
