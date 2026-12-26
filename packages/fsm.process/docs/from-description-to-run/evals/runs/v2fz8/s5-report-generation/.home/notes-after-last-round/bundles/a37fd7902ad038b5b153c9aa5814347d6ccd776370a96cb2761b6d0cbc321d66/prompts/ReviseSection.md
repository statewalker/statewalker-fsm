Read `text`, `fixes`, `requestedChange`, `heading`, `question`, `bulletPoints` and `brief` with `read_data`.

Revise the text so that every item of `fixes` is mended, and keep the rest as it is, the change in `requestedChange` included when there is one.

Return `revisedText`, the whole text in Markdown without the section's heading (a heading inside it is at level 3 or below), and `event`: `sectionRevised`, the only event you may report.

If you cannot do the work, return nothing and say why: it is then tried again.
