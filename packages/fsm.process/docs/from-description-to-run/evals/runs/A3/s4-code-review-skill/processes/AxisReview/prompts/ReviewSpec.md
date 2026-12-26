Does the diff faithfully implement the originating issue or spec?

The repository is the folder named by the variable `repo`: only read it. See the changes with the
command in `diffCommand`, run inside that folder (`cd "<repo>" && <diffCommand>`); `commits` lists the
commits it covers. The spec is what `sources` names: its text is the variable `sourceText`; when that
is empty, `sources` holds a path inside the repository: read that file.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the
implementation looks wrong. Quote the spec line for each finding (for scope creep, the line it goes
beyond). Under 400 words. Whether the code follows the repository's conventions is not your question.

Write the report to `report.md` in Markdown. It is copied as it is under a heading of its own, so use
no `#` or `##` heading (`###` at most). When you find nothing, say so in one sentence.

Return with `submit_outputs`:

- `event`: `reviewWritten`
- `findings`: one entry per finding of the report, in its order; an empty list when there is none:
  `kind` (`missing`, `creep` or `wrong`), `specLine` (the spec's line, quoted) and `issue` (what is
  wrong, in one sentence)
- `worst`: the worst of these findings, in one line; the empty string when there is none

When the previous visit was sent back, read `report.md` and change only what the reason names.
