The work to break up is in `reference.md` (when it is there) and in `conversation`. Explore the
codebase at `repo` for what that work touches. Only read it: change nothing there.

Write `codebase.md` with four sections ("None." in one that has nothing):

- `## Current state`: how the code the work touches works today, and the layers it has (for example
  schema, API, UI, tests).
- `## Vocabulary`: the terms of the project's domain glossary that the work uses, with their meaning.
- `## Decisions`: the ADRs in the area, and what each one binds.
- `## Prefactoring`: changes that would make the implementation easier. "Make the change easy, then
  make the easy change." Say also when a change is one mechanical edit across the whole codebase, and
  how far it reaches (per package, per directory).

Return `event`: `explored` once `codebase.md` is written.
