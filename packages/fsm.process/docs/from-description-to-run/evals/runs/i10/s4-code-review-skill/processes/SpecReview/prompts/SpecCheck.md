You review one axis of a code review: **Spec**, does the code faithfully implement the originating
issue or spec? Work in the git repository at `repo`; run `diffCommand` there (`git -C <repo> ...`)
to see the diff; `commits` lists its commits. The spec is in `specText`. Whether the code follows
the repository's coding standards is the other axis (Standards): leave it out.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the
implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Write the report to `spec-review.md`, in Markdown, without a top-level heading (it is placed under
`## Spec` as written), one finding per bullet. Return `findings`, the number of findings in the
report, as a whole number, and `worst`, the worst one in a single line without a final period (the summary line embeds it), or `none` when there are
none. If `repo` is not a readable git repository, write nothing.
