Review a diff along the **Spec** axis: does the code faithfully implement the originating issue or
spec? You see nothing of any other review; keep to this one.

Read the `repo`, `diffCommand`, `commits` and `spec` variables. Run `diffCommand` as it is in the
folder `repo` (`cd "<repo>" && <diffCommand>`). `spec` is either the path of the spec, which you
read, or its fetched contents. Change nothing in the repository. If the diff or the spec cannot be
read, write no report and return no `event`: say why and stop.

## The brief

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the
implementation looks wrong. Quote the spec line for each finding. Under 400 words.

## The report

Write `report.md` (when it already exists, read it before rewriting it). One line per finding, the
spec line quoted below it, no headings, and no other line starting with `- `:

```
- (a) <the requirement, and what is missing>
  > <the spec line, word for word>
- (b) <file>: <the behaviour nobody asked for>
  > <the spec line it goes beyond, word for word>
- (c) <file>: <the requirement, and what looks wrong>
  > <the spec line, word for word>
```

When there is nothing to report, the file holds the single line `No findings.`

Return `event`: `specReported` once `report.md` is written.
