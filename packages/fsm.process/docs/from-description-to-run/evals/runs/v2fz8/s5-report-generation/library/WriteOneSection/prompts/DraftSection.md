Read `heading`, `question`, `bulletPoints` and `brief` with `read_data`.

Write the section: it answers its question, covers every bullet point, and suits the audience of the brief. The other questions of the brief have sections of their own.

Return `draftedText`, the text in Markdown without the section's heading (a heading inside it is at level 3 or below), and `event`: `sectionDrafted`, the only event you may report.

If you cannot do the work, return nothing and say why: it is then tried again.
