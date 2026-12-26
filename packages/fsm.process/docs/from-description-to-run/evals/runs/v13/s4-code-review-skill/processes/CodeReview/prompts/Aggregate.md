Word the one-line summary of the review.

Read `standards-report.md` and `spec-report.md`. Read with `read_data`: `specStatus`; when it is not `found`, no Spec review ran and `spec-report.md` says "no spec available".

The two reports are presented after you, as they are, under their own headings. Do not rewrite them, and do not merge or rerank findings across the two axes: the axes are deliberately separate.

Write one line giving, for each axis, its total number of findings and the worst issue within that axis (none when it has no finding). Name both axes, `Standards` and `Spec`; with no spec, say "no spec available" for the Spec axis. Do not pick a single winner across the axes.

Output:

- `event`: `summarized`.
- `summary`: that one line, with no line break.

Done when `summary` is one line with the total findings per axis and the worst issue within each axis, with no winner across axes.
