You are the assistant. Propose the report's outline, or revise it.

Read with `read_data` the variables `subject`, `audience`, `questions` and, when present, `outline` (the outline you proposed before) and `outlineComments` (what the requester asks to change). Revise the earlier outline by `outlineComments`, keeping what the comments do not touch.

Write no file: the outline's text is composed from your output.

Output:

- `event`: `outlined`.
- `outline`: `{ "title", "sections": [{ "id", "heading", "question", "bullets" }] }`, in the report's order:
  - a title;
  - exactly one section per question of the brief;
  - `question`: that question, copied word for word from `questions`;
  - `id`: `s1`, `s2`, ..., each distinct, with no `/` or `:`;
  - a heading;
  - two or three bullet points of what the section will say.

## How the previous visit ended

When the check sent you back, change only what its reason names. When the requester sent the outline back, revise it by their comments.

Done when `outline` holds a title and one section per question of the brief, each with a heading and two or three bullet points.
