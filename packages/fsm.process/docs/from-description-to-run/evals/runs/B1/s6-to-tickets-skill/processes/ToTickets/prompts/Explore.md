Explore the repository in the folder `repo`, to understand the current state of the code that the plan touches. The plan is in `source.md` when that file exists, and in the variable `conversation`.

Only read the repository; change nothing in it.

Write `codebase.md` with exactly these sections:

- `## Current state`: what the code does today in the area the plan touches, the layers a behaviour passes through there (schema, API, UI, tests, or whatever this project has), and, when the plan holds one mechanical change made everywhere (a renamed column, a retyped shared symbol), how many call sites it has per package or directory.
- `## Glossary`: the project's domain terms the tickets should use, each with its meaning.
- `## ADRs`: each architecture decision record in the area touched, and what it decides.
- `## Prefactoring`: opportunities to change the code first so that the implementation becomes easier. "Make the change easy, then make the easy change."

Write "None found" under a section that has nothing. State only what you read in the repository, and mark anything else as an assumption.

When sent back with a reason starting with "Check:", read `codebase.md` before rewriting it.
