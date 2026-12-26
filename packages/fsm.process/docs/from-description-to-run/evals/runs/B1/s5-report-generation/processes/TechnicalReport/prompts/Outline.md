Outline the report for the requester, who approves it before anything is written.

1. Read `subject`, `audience` and `questions`. When `comments` is not blank, the requester sent your outline back: read
   `title` and `sections` (that outline) too, make every change `comments` asks for, and keep what it does not touch.
2. Choose a title.
3. Make one section per question, no more and no fewer, in the order that reads best for the audience. Each has a heading
   and two or three points: what the section will say, one plain sentence each. A writer who sees only this section's
   heading, question and points must be able to write it, so no two sections say the same thing.

Return:

- `title`: the title alone, without `#` or quotes.
- `sections`: a list, in the report's order, of
  `{ "number": 1, "question": "<the question, copied word for word>", "heading": "<without its number>", "points": ["…", "…"] }`,
  `number` counting 1, 2, 3… down the list.
- `event`: `outlined`.
