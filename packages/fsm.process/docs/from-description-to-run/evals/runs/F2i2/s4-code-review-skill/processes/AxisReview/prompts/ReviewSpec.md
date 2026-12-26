Read the variables `repo`, `diffCommand`, `commits`, `specSource` and `specText` with `read_data`:
`specText` is the spec, `specSource` where it was found. Run `diffCommand` with Bash inside `repo`
(`cd "<repo>" && <diffCommand>`). Change nothing in the repository.

The brief:

> Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
> that wasn't asked for (scope creep); (c) requirements that look implemented but where the
> implementation looks wrong. Quote the spec line for each finding. Under 400 words.

## What to write and return

Write `report.md` in this run's folder on every round, also when there is nothing to report (say so in
one sentence). It is pasted as it is under a `## Spec` heading: start no line with `# ` or `## ` (use
`###` or lower), and keep the diff's leading `+`, `-` or space on the lines you quote.

Return:

- `specFindings`: a list with one object per finding of the report, `[]` when there are none:
  - `kind`: `missing` for (a), `scopeCreep` for (b), `wrong` for (c);
  - `specLine`: the spec line, quoted word for word from `specText` (one passage, no ellipsis); for scope creep, the line the behaviour goes beyond;
  - `finding`: what the diff does or lacks, with the file.
- `specWorst`: the worst of these findings in one sentence, or `""` when there are none.
- `event`: `reviewed`.

When the last round was sent back, follow the reason: read `report.md` if it exists, then write it
again and return every variable again.

If `diffCommand` cannot be run (the repository is missing, the command fails), write nothing and
return nothing.
