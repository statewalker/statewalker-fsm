The codebase is the folder named by the `repo` variable (an absolute path): read it with `Read` and `Bash` (`ls`, `grep`, `find`). Do not change it.

For the work in `context.md`, find:
- the project's domain glossary (often `CONTEXT.md` or a glossary file): the terms the tickets should use;
- the ADRs (architecture decision records, often under `docs/adr/`) for the area the work touches;
- opportunities to prefactor the code so the change becomes easy ("make the change easy, then make the easy change").

Write `exploration.md` with exactly these three headings, each followed by a short bullet list of what you found, or `None found`:

```
## Glossary
## ADRs
## Prefactoring
```

When the `repo` folder does not exist or cannot be read, write nothing and stop: the step fails.
