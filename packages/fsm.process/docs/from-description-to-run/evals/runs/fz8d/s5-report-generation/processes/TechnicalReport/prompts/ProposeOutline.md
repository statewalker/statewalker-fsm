Propose the outline of the technical report for the `brief` variable (read it with `read_data`):
its subject, its audience and its questions.

Write:

- a title for the report;
- exactly one section per question of the brief, in the order the report should be read;
- for each section a heading and two or three bullet points of what it will say, worded for the
  audience. No heading and no bullet point is blank.

Return them in the variable `outline`: `{ "title", "sections": [{ "id", "heading", "bullets" }] }`.
The ids are `s1`, `s2`, `s3` and so on, following the order of the sections in the outline.

Write the same outline to `outline.md` for people to read: the title as the top heading, then each
section's heading with its bullet points under it. The title, every heading and every bullet point
appear there with the same wording as in `outline`.

Return `event`: `proposed`.

When the requester sent the outline back, the variable `outlineComments` holds their comments and
`outline.md` holds the outline they read. Revise that outline by the comments, keeping what they do
not ask to change. The outline still has one section per question, with ids in outline order.

## How the previous visit ended

When the check sent your outline back, change only what the reason names.

Done when the outline holds a title and one section per question of the brief, each section with a
heading and two or three bullet points, and `outline.md` holds that same outline.
