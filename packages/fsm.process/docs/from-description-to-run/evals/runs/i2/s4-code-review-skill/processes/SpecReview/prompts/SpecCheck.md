Run `diffCommand` (the repository is at `repo`); `commitList` lists the commits. Read the spec
named by `specSource`: a repo-relative file (Read it in `repo`), or an issue reference, fetched
with the workflow the tracker doc `tracker` describes. When the spec cannot be read, fail: do not
review without it.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the
implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Write the report to `review.md`. Set `findingCount` to the number of findings (a number) and
`worst` to the worst finding in one line (`none` when there is none).
