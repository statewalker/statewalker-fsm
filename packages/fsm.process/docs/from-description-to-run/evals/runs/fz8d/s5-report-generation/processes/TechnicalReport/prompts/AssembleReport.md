Write the introduction and the conclusion of the technical report.

Read the variables `brief` (the subject, the audience, the questions) and `outline` (the title and
the sections in order) with `read_data`. Then, for every section of `outline.sections`, read its
accepted text with `read_data`, `shared: "sections/<id>.md"`, where `<id>` is the section's id.
Read the sections each time: on a later visit some of them have been rewritten.

Write two files in Markdown, both worded for `brief.audience`:

- `introduction.md`: what the report is about, which questions it answers, how its sections follow
  one another.
- `conclusion.md`: what the sections found, as answers to the questions of the brief.

Say only what the sections support. Each file needs text and no heading line (no line starting with
`#`): the headings are added when the report is composed. Do not copy the sections, the title or the
reviewer's notes into these files; the report is composed from them afterwards.

Return `event`: `framed` once both files are written.

When the previous visit ended with a reason (`## How the previous visit ended`), change only what the
reason names.

Done when `introduction.md` holds the introduction and `conclusion.md` holds the conclusion.
