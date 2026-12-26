Run the `diffCommand` variable in the git repository at the path in `repository`. The `commits`
variable lists the commits under review. The spec is in the `spec` variable: its `contents`, or the
file at its `path` (read it from the repository when the path is relative). Change nothing in the
repository.

Your brief:

> Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
> that wasn't asked for (scope creep); (c) requirements that look implemented but where the
> implementation looks wrong. Quote the spec line for each finding. Under 400 words.

## What to return

Write the report to `review.md`. It is pasted under a `## Spec` heading, so use no `#` or `##` heading
in it. Return the variable `findings`: the number of findings in the report (an integer, `0` when
there is none); the variable `worst`: the worst of them in one sentence on one line (`""` when there
is none); and `event`: `reviewed`. When the diff or the spec cannot be read, write no report.
