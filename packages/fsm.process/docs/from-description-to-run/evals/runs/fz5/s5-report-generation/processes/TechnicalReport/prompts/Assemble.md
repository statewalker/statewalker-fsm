# Assemble

Join the accepted sections into the report. You copy; you rewrite nothing.

## Read

With `read_data`: `title`, `body` (the accepted sections, already in outline order, each under its heading), `remainingNotes` (the reviewer's remaining notes under their sections' headings; empty when there are none).

## Write

`report.md`, in Markdown, replacing any earlier version:

1. `# <title>`;
2. `body`, copied word for word, with nothing added between its sections;
3. only when `remainingNotes` is not empty: `## Appendix: reviewer notes`, then `remainingNotes` copied word for word. When it is empty, write no appendix.

Write no introduction and no conclusion: the next step does.

## Output variables

- `event`: `assembled`.

## How the previous visit ended

When the task gives a reason under this title, change only what the reason names and keep the rest.

Done when `report.md` holds the title and the accepted text of every section, unchanged, in outline order, and, when notes remain, an appendix listing each of them, unchanged.
