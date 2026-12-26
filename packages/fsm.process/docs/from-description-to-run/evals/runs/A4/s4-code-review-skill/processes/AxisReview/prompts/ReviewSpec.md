Review the diff that `diffCommand` prints (the commits are in `commits`) against the spec in `spec` (found at
`specRef`). Read the whole spec with `read_data` when it is cut. Open files of the repository at `repo` when
the diff alone does not settle a point; only read it. If the diff command fails, write nothing and stop,
saying why.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't
asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote
the spec line for each finding. Under 400 words.

Write the report to `report.md` in Markdown. It is copied as it is under a heading `## Spec`: give it no
heading of level 1 or 2. With no finding, it says so in one sentence.

Return the variables:

- `specFindings`: one entry per finding of the report. `kind` is `missing` (missing or partial), `scopeCreep`
  or `wrong`; `specLine` the spec line the report quotes for it, copied word for word, without an ellipsis (for
  scope creep, the line it goes beyond; when no line comes close, the words `not in the spec`, in the report
  too); `finding` the finding in one sentence.
- `worst`: the worst issue of the report in one line; the empty string when there is no finding.
- `event`: `specReviewed`.
