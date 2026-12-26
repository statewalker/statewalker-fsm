Propose the report's outline.

Read the `brief` variable (`read_data`): `subject`, `audience`, `questions`. Read `outlineComments` if it is set.

Write `outline.json`:

```json
{ "title": "…", "sections": [{ "heading": "…", "bullets": ["…", "…"] }] }
```

- a non-empty title;
- exactly one section per question of the brief, in the questions' order;
- a heading on each section, different from every other heading;
- two or three bullet points on each, saying what the section will say to answer its question for the audience.

When the outline was sent back (`outlineComments` is set and `outline.json` exists), revise it to meet each comment.

Return `event`: `proposed`.

## How the previous visit ended

When the previous visit was sent back by a check, change only what the reason names.

Done when `outline.json` holds a title with one section per question, each with a heading over two or three bullet points, meeting each comment.
