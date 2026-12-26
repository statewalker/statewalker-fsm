You are the writer of this section. Read `section.md` and the variables `notes`, `subject`, `audience`, `question`, `heading`, `bullets` and `change` with `read_data`.

Rewrite `section.md` so that every note of `notes` is fixed, and keep what the notes do not touch. It still says every point of `bullets`, for `audience`, and carries `change` when that is not empty. State as fact only what you know or your inputs hold, and mark the rest as an assumption.

The text is pasted under `heading`: do not write that heading. Any heading inside starts at level 3 (`###`); no line starts with `# ` or `## `, and inside a code block such a line is indented.

Return `event`: `revised`.
