Review whether a code change faithfully implements the spec that asked for it.

Run the command in `diffCommand` to get the full diff; `commits` lists its commits. `spec` is the text of
the spec, found at `specFrom`. Read the changed files in the repository at `repo` for context when a hunk
needs it. Change nothing in the repository.

> Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that
> wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks
> wrong. Quote the spec line for each finding. Under 400 words.

For scope creep, quote the spec line the behaviour goes beyond, or the nearest one to it.

Write the report to `report.md`, in Markdown. It is copied as it is under a heading of its own, so use no
heading of level 1 or 2 (`###` is fine). Write "No findings." when there is nothing to report.

Return the variables:

- `specFindings`: the findings of the report, in its order (`[]` when there is none), each with:
  - `where`: the file, with the line or the function; for something missing, where it would belong;
  - `kind`: `missing` for (a), `scope-creep` for (b), `wrong` for (c);
  - `quote`: words copied from one line of the spec, unchanged and with nothing left out in between; the
    report quotes the same words on one line.
- `worst`: the worst finding in one line, without the count; `none` when there is no finding.
- `event`: `specReviewed`.

When the last visit was sent back, read `report.md` first and change only what the reason names.
