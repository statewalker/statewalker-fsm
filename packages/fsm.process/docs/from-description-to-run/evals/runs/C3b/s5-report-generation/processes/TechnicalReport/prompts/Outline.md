Read the variable `brief`: the report's subject, its audience and the questions it must answer.

Propose the outline: a title for the report and exactly one section per question, in the order a
reader of this audience should meet them. Each section has a heading that names its topic and two or
three bullet points, each one sentence saying what the section will say in answer to its question.

When `comments` is present, the requester sent back the outline now in `outline`: make every change
the comments ask for and leave the rest as it was. If a comment asks for a section that answers no
question of the brief, or for one to be dropped, keep one section per question and carry the comment
as far as it can go in the headings and bullet points.

Return with `submit_outputs`:

- `outline`: `{ "title": "...", "sections": [{ "id": "s1", "question": "...", "heading": "...", "bullets": ["...", "..."] }] }`,
  the sections in report order. `id` is `s1`, `s2`, ... , each used once; on a revision a section keeps
  the id it had. `question` is the brief's question, copied word for word.
- `event`: `outlined`.
