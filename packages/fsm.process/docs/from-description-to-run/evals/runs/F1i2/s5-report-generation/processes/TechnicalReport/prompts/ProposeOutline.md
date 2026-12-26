Propose the outline of a technical report from the `brief` variable: its `subject`, its `audience`
and the `questions` the report must answer.

Return the variable `outline`:

- `title`: the report's title;
- `sections`: exactly one section per question of the brief, in the order the report reads best. Each
  has `id` (`s1`, `s2`, … in report order, none repeated), `question` (the brief's question, copied
  word for word), `heading`, and `points` (two or three bullet points saying what the section will
  say, without a leading dash), pitched at the audience.

Do not add a section for an introduction, a conclusion or an appendix: they are not part of the
outline.

When `outlineComments` is not empty, the requester sent the previous `outline` back: revise it as the
comments ask and keep what they do not touch. The outline still holds one section per question of the
brief; a comment cannot add or remove a section.
