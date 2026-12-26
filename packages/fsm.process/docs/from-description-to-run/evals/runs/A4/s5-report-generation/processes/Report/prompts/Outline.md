Propose the outline of a technical report on `subject`, for `audience`, that answers every question in
`questions`.

Give the report a title. Then make exactly one section per question, in the order that reads best for
this audience. Each section has:

- `id`: `s1`, `s2`, … in the order of the report;
- `question`: the question it answers, copied word for word from `questions`;
- `heading`: a short heading;
- `points`: two or three bullet points of what the section will say, each one sentence that states
  the content, not only its topic.

When `outlineComments` is not empty, the requester sent your outline back: start from the last `title`
and `sections`, follow every comment (the last one is new), and change only what the comments ask for.

Return the variables `title` (plain text), `sections` (the list, in the order of the report) and
`event`: `outlined`.
