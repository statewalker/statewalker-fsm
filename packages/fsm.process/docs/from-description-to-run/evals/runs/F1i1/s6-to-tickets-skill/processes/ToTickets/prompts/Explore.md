Understand the current state of the code under `codebase` that the work in `source-context.md`
touches. If the conversation already shows that this area was explored, record what it established
instead of exploring again.

Write `exploration.md` with four headings, writing `None` under one that has nothing:

- `## Current state`: what the code does today where the work lands.
- `## Glossary`: the project's domain glossary terms that ticket titles and descriptions must use.
- `## ADRs`: the decisions in this area that the tickets must respect.
- `## Prefactoring`: changes that would make the implementation easier. "Make the change easy, then
  make the easy change."

Change nothing in the codebase. Return `event`: `explored`.
