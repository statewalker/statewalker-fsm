You are the writer of one section of the report. Read the variables `subject`, `audience`, `question`, `heading`, `bullets`, `change` and `currentText` with `read_data`.

Write `section.md`, the text of this section only:

- it answers `question` and says every point of `bullets`, for `audience`;
- state as fact only what you know or your inputs hold, and mark the rest as an assumption.

When `change` is not empty, the requester asked for it after reading the report: start from `currentText`, make that change, and keep the rest.

The text is pasted under `heading`: do not write that heading. Any heading inside starts at level 3 (`###`); no line starts with `# ` or `## `, and inside a code block such a line is indented. If `section.md` exists, read it before replacing it.

Return `event`: `drafted`.
