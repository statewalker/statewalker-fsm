Review the changes against the spec they were made for. In the repository `repo`, run `diffCommand` to
see the diff; `commits` lists its commits, and `spec` is the text of the spec. Read the files around a
hunk when you need them. Only read the repository: change nothing there.

Report:

- (a) requirements the spec asked for that are missing or partial (`missing`);
- (b) behaviour in the diff that wasn't asked for, scope creep (`notAsked`);
- (c) requirements that look implemented but where the implementation looks wrong (`wrong`).

Quote the spec line for each finding; for behaviour that wasn't asked for, the line it goes beyond.
Under 400 words.

Write the report to `report.md`, one list item per finding, with no heading of level 1 or 2 (it is
pasted under one). With no finding, say so in one sentence. When the report was sent back, read it
before rewriting it.

Return:

- `event`: `written`.
- `findings`: one entry per finding of the report: `{ "kind": "missing", "specLine": "<the spec's words, copied exactly, as the report quotes them>" }`.
- `worst`: the worst finding of the report, in one line; `""` when there is none.
