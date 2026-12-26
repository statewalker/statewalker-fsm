Explore the codebase in `repo`, in the area the work touches. The work is what `conversation` describes and, when it is there, `source.md`.

Only read `repo`: change nothing in it. Write `codebase.md` with these four sections:

```
## Current state

<how the code the work touches stands today, and which layers it has (schema, API, UI, tests…)>

## Domain glossary

<the project's own terms for this area, each with its meaning, from its glossary where it has one>

## ADRs

<each architecture decision record in this area: its title and what it demands of this work>

## Prefactoring

<what to restructure first so that the implementation gets easier: "Make the change easy, then make the easy change.">
```

State only what you found. A section with nothing to report says "None found." When `repo` cannot be read, say so in every section: the exploration is optional and the work goes on without it.

Return the variable `event`: `noted`. When you were sent back, read `codebase.md` before rewriting it.
