Read `source.md` (the work to break into tickets) and `context`, then explore the codebase at the path `repository` (when it is empty, the codebase `context` names). Only read it; change nothing there.

Write `findings.md` with these four headings, each filled from what you read ("None found." where there is nothing):

```
## Current state
<what the code does today in the area of the work, layer by layer (schema, API, UI, tests, as the project has them)>

## Glossary
<the project's domain terms that ticket titles and descriptions should use, each with its meaning>

## Decisions
<the ADRs of the area the work touches, and what each one binds>

## Prefactoring
<changes that would make the implementation easier: "Make the change easy, then make the easy change.">
```

Name any wide refactor the work needs (one mechanical change whose blast radius fans across the whole codebase) under Prefactoring, with its call sites by package or directory. When the codebase cannot be read, say so under Current state.

Return the variable `event`: `mapped` once `findings.md` is written.
