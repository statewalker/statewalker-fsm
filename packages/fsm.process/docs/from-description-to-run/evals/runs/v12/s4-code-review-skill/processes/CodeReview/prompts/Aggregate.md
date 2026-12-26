Put the two reviewers' reports side by side.

Read with `read_data` the variable `specMissing`, the shared file `standards-report.md`, and, when `specMissing` is false, the shared file `spec-report.md`.

Write the output `report`, in Markdown:

1. A `## Standards` heading, then the Standards report, verbatim or lightly cleaned.
2. A `## Spec` heading, then the Spec report, verbatim or lightly cleaned. When `specMissing` is true, write there "no spec available" (the Spec review was skipped).
3. As the very last line, one line starting `Summary: ` that gives, for Standards first and then for Spec, the total number of findings and the worst issue within that axis (if any). For example: `Summary: Standards: 3 findings, worst: …; Spec: 1 finding, worst: …`. With no spec: `…; Spec: no spec available`.

Do **not** merge, move or rerank findings across the axes, and do not name a single winner or an overall worst issue: the two axes are deliberately separate, so that one cannot mask the other. Add no findings of your own.

Outputs: `report` and `event`: `reviewed`.

## How the previous visit ended

When your last report was sent back, change only what the reason names.

Done when `report` holds both reports under their own headings and ends with the one-line summary.
