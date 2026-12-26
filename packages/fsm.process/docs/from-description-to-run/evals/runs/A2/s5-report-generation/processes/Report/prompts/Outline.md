Propose the outline of a technical report on `subject`, for the readers `audience` names, that answers
every question in `questions`.

Give exactly one section per question. A section's bullet points say what the section will state, in full
sentences, so that its writer and its reviewer can both work from them alone. Order the sections as the
reader needs them.

When `comment` is not empty, the requester sent back the outline now in `title` and `sections`: revise it as
the comment asks, and leave the rest as it is.

Return the variables:

- `title`: the report's title.
- `sections`: a list of `{ "number", "question", "heading", "points" }`: `number` 1, 2, 3… in outline order;
  `question` one entry of `questions`, copied word for word; `heading` a short heading without its number;
  `points` two or three bullet points, without a leading dash.
