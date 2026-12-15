Explore the codebase at the path in `repo` (use `Bash` and `Read`: list the files, read the README,
the glossary, the ADRs, and the code the work in `context.md` touches).

Write `exploration.md` with exactly these sections:

- `## Glossary`: the domain terms the tickets must use, one per line (`- **Term**: meaning`), and
  the words to avoid;
- `## ADRs`: each ADR in the area the work touches, one per line (`- ADR <n>: <rule>`);
- `## Prefactoring`: opportunities to prefactor the code so the change becomes easy ("make the change
  easy, then make the easy change"), one per line, or `- None`.

When the `repo` folder does not exist or cannot be read, write nothing: the step fails and the
breakdown goes on without an exploration.
