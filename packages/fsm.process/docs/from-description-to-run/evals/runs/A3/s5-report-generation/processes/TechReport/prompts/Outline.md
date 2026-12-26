Propose the outline of a technical report on `subject`, for `audience`, that answers every question
in `questions`.

Read the variables first. When `outlineComments` holds comments, `title` and `sections` are your
last proposal: revise it as the last comment asks, keep what earlier comments asked, and leave the
rest as it was.

Return:

- `title`: the report's title.
- `sections`: exactly one section per question, in the order the report should present them. Each is
  `{ "id", "question", "heading", "points" }`: `id` is `s1`, `s2`, … in that order; `question` is the
  question it answers, copied word for word from `questions`; `heading` is a short heading, without
  a number or `#`; `points` holds two or three bullet points, one sentence each, of what the section
  will say.
- `event`: `outlined`.
