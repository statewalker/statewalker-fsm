Propose the outline of the technical report the `brief` variable asks for: its `subject`, its
`audience` and its `questions`.

Return the variable `proposal`, an object of exactly this shape:

```json
{ "title": "…", "sections": [{ "heading": "…", "points": ["…", "…"] }] }
```

- One section per question of the brief, in the order of the questions, no other section (the
  introduction and the conclusion are written later).
- `heading` names what the section answers, in plain text without `#`.
- `points` holds two or three bullet points of what the section will say to answer its question.

When the requester sent an outline back, `outline` holds it (its `id`s are not yours to return) and
`outlineComment` says what to change: change that, and keep the rest.

Return `event`: `proposed`.
