Propose the outline of a technical report on `subject` for `audience`, answering `questions`.

Read the input variables. Then decide a title for the report and one section per question, in the
order that reads best for the audience. For each section choose a heading, and two or three bullet
points saying what the section will say (statements it will make, not topics).

When `outlineComments` is there and the requester sent the outline back, start from the previous
`title` and `sections` and change what the comments ask; keep the rest.

Return:

- `title`: the report's title, one line of plain text.
- `sections`: the sections in outline order, exactly one per question, each
  - `id`: `s1`, `s2`, … in outline order, each used once;
  - `question`: the question it answers, copied word for word from `questions`;
  - `heading`: one line of plain text, without `#` or a number;
  - `points`: two or three bullet points, each one plain sentence without a leading dash.
