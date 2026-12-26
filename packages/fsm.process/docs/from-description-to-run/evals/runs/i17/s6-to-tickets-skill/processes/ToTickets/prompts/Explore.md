Read the variable `repo` with `read_data` (the path of the codebase) and the file `context.md` (what the tickets are about).

Explore the codebase at `repo` (with `Bash` and `Read`: `ls`, `git -C <repo> log`, reading files; change nothing there) to understand the current state of the code in the area the request touches:
- its domain glossary (a `CONTEXT.md`, a glossary, the names the code uses): the terms ticket titles and descriptions must use;
- its ADRs (`docs/adr/` or similar) in the area touched: what they decide that the tickets must respect;
- opportunities to prefactor the code so the change becomes easy ("make the change easy, then make the easy change").

Write `exploration.md` (read it first if it exists):

```
## Glossary

<one term per line, with its meaning>

## ADRs

<one line per ADR in the area: its number, title and what it requires; or none>

## Prefactoring

<one line per prefactoring that makes the change easier, and why; or none>
```

If `repo` does not exist or cannot be read, write nothing.
