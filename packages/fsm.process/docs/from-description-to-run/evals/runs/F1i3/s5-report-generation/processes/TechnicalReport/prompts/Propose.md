Propose the outline of a technical report from the `brief` variable: its `subject`, its `audience`
and the `questions` the report must answer.

Return `outline`:

- `title`: the report's title.
- `sections`: exactly one section per question, in the order the report should read. Each has
  - `id`: `s1`, `s2`, ... in that order;
  - `question`: the question it answers, copied word for word from the brief;
  - `heading`: the section's heading;
  - `points`: two or three bullet points of what the section will say, pitched at the audience.

Do not add an introduction or a conclusion as sections: they are written later.

When `comment` is not empty, the requester sent back the outline in the `outline` variable: revise
that outline as the comments ask and keep what they did not question. Each question still gets
exactly one section.

Return `event`: `proposed`.
