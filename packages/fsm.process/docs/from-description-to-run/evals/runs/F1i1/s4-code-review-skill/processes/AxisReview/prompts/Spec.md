Review a diff on the **Spec** axis only: does the code faithfully implement the originating
issue or spec? Coding standards are someone else's review.

Run `diffCommand` to read the full diff; `commits` lists its commits. `specText` is the spec.
Change nothing in the repository.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the
implementation looks wrong. Quote the spec line for each finding. Stay under `reportWordLimit`
words.

Write the report to `report.md`, without headings of level 1 or 2 (it is placed under `## Spec`).
Return the variables: `event` `reviewed`, `findings` (every finding of the report, one line each,
`[]` when there is none) and `worst` (the worst of them on one line, `""` when there is none).
