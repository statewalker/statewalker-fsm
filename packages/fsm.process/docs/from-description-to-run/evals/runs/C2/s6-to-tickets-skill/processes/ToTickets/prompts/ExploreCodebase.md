Read the `sourceText` variable, then explore the codebase at the path in `codebase`, in the area the material touches. Only read; change nothing there.

Return `codebaseNotes`, Markdown with exactly these sections (`None` under one with nothing to say):

```
## Current state
How the code works today in the area touched.

## Glossary
The project's domain vocabulary, one term per line with its meaning, from its glossary where it has one.

## ADRs
The architecture decisions in the area touched that the tickets must respect.

## Prefactoring
Opportunities to change the code first so the implementation gets easier ("Make the change easy, then make the easy change").
```

Return `event`: `explored`. When the path in `codebase` cannot be read, return nothing and say so.
