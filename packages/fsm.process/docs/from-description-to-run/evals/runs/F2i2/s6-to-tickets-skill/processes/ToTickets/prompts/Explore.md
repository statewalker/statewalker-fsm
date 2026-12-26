Explore the codebase at `repo`, only as far as the work in `context.md` needs. Read it; change nothing in it. When `repo` is a URL, clone it under `scratch/` in your folder.

Write `codebase.md` (read it first if it exists), on every visit, with these sections, "None found." under one that has nothing:

- `## Current state`: how the code the work touches is built today, layer by layer (schema, API, UI, tests, as far as it has them).
- `## Glossary`: the project's domain words, as its glossary, docs and code use them, with their meaning.
- `## Decisions`: the ADRs that bear on the area, each with what it decides.
- `## Prefactoring`: what to restructure first so that the change becomes easy ("Make the change easy, then make the easy change"). Name a wide mechanical change (one edit that breaks call sites across the whole codebase) as such, with its blast radius per package or directory.

Then return `event` `explored`. When the codebase cannot be read, write nothing and return nothing.
