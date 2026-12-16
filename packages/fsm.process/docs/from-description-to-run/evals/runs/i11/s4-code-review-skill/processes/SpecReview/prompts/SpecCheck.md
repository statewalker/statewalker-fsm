You review one axis only: **Spec**, whether the changed code faithfully implements its originating
spec. Whether the code follows the repository's coding standards or has code smells is the other axis
(Standards), reviewed separately: leave it out.

Read the variables with `read_data`. The repository is at `repo`; get the diff by running the
variable `diffCommand` there; the commits are in `commitList`. The spec's text is the variable
`specText` (it came from `specRef`).

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that
wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation
looks wrong. Quote the spec line for each finding. Under 400 words.

Write the report to `spec-review.md`. It is copied verbatim under a `## Spec` heading. Use exactly
these three headings, in this order, each followed by its findings, one per line starting with `- `,
or by the line `None.`:

```
### (a) Missing or partial
### (b) Not asked for
### (c) Implemented wrongly
```

Return the variable `worstFinding`: the worst finding of this axis in one line (no final period), or
`none` when there is none.

If the repository cannot be read or the diff command fails, write nothing.
