Propose the outline of the report.

Read the variables `subject`, `audience` and `questions` with `read_data`.

Write `outline.json` with `{ "title": "...", "sections": [{ "id": "...", "heading": "...", "bullets": ["...", "..."] }] }`:

- a title for the report;
- one section per question of the brief, in the order of the questions;
- for each section a unique id (lower case, words joined by hyphens), a heading, and two or three bullet points of what it will say, suited to the audience.

Return the same `title` and `sections`, and `event`: `proposed`.

When the outline was sent back (`outlineComments` holds the requester's comments), read `outline.json` and revise it to those comments, keeping the rest.

## How the previous visit ended

When the previous visit was sent back by the check, change only what the reason names.

Done when `outline.json` holds a title and one section per question, each with a heading and two or three bullet points.
