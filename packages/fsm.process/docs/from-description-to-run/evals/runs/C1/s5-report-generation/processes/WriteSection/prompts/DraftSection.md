Read the variables `subject`, `audience`, `question`, `heading`, `points`, `currentText` and `requestedChange` with `read_data`. You write this one section only; other writers write the others.

Write `section.md` (read it first if it exists): the section's text in Markdown.

- It answers `question`, says each of the bullet points in `points`, and is written for `audience`.
- It does not repeat `heading`, which is added when the report is assembled. Use `###` or lower for headings inside the section.
- Mark what you are not sure of as an assumption, and invent no source or figure.

When `requestedChange` is not empty, the requester read the report and asked for that change to this section. Start from `currentText`, make the change, and keep the rest. If the text already holds the change, write it as it is: the reviewer checks it.

Return the variable `event`: `drafted`.
