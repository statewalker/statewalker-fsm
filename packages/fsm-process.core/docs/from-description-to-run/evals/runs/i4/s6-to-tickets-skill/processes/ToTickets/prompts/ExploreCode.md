Explore the repository at `repo` (read-only: Read, and Bash for `ls`, `git log`, `grep`) to understand the current state of the code in the area `request` (and `reference.md`, when present) touches.

Write `exploration.md` with exactly these three sections:

- `## Glossary`: the domain terms (from a glossary such as `CONTEXT.md`, or the code's own names) the ticket titles and descriptions must use, one `- **Term**: meaning` per line;
- `## ADRs`: each architecture decision record that applies to the area, one line each, with what it requires;
- `## Prefactoring`: refactors that would make the change easy ("make the change easy, then make the easy change"), one per line; none is fine.

Set `prefactors` to the number of lines under `## Prefactoring`. Do not change the repository. When `repo` does not exist or cannot be read, write nothing and stop: the step fails, and drafting goes on without it.
