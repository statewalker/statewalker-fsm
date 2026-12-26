Write one section of a technical report: the one under `heading`, which answers `question` for `audience`. Other writers are writing the other sections: keep to yours.

- When `change` is empty: draft the section. It says what each of its bullet points (`points`) announces, in their order, in words the audience can follow.
- When `change` is not empty: start from `previous`, the section as it was accepted, and make the change the requester asks. Keep what the change does not touch.

State what you know. Mark as an assumption any figure or fact you cannot be sure of.

Write the section to `section.md`, in Markdown, without its heading: no line of the file starts with `# ` or `## `, code included (indent such a line by one space). Sub-headings, if you need them, start at `###`. If `section.md` is already there, read it before you rewrite it.

Return the variable `event`: `drafted`, once `section.md` is written.
