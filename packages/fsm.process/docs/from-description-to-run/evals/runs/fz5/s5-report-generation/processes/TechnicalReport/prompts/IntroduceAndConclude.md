# Introduce and conclude

Write the introduction and the conclusion of the report.

## Read

- With `Read`: `report.md`, the title, the sections and, when notes remain, the appendix.
- With `read_data`: `subject`, `audience`, `questions`, `title`, `body` (the sections' text, which must not change), `remainingNotes` (the appendix's text, which must not change; empty when there is none).

## Do

- The introduction tells the audience what the report is about, why it matters to them and which questions it answers.
- The conclusion gives the answers the sections reach. State nothing the sections do not support.

## Write

`report.md`, whole, in this order:

1. `# <title>`;
2. `## Introduction` and its text;
3. the sections, word for word as in `body`, with nothing inserted between them;
4. `## Conclusion` and its text;
5. only when `remainingNotes` is not empty: `## Appendix: reviewer notes` with the notes word for word.

## Output variables

- `event`: `completed`.

## How the previous visit ended

When the task gives a reason under this title, change only what the reason names and keep the rest.

Done when `report.md` holds the title, an introduction, every section unchanged in outline order and a conclusion, and, when notes remain, an appendix listing each of them.
