Propose the outline of a technical report from the `brief` variable: its `subject`, its `audience`
and its `questions`.

Return `outline`:

- `title`: the report's title.
- `sections`: exactly one section per question of the brief, in the order the report should read.
  Each has `id` (short, unique in the outline: lower-case letters and digits joined by hyphens),
  `question` (the question it answers, copied from the brief word for word), `heading`, and
  `bullets` (two or three points saying what the section will say, pitched at the audience).

Return `event`: `outlineDrafted`.

When `comments` is not empty, the requester sent the `outline` variable back: revise that outline as
the comments ask and keep what they do not mention. The brief stays as given, so there is still
exactly one section per question, even when a comment asks for another number of sections.
