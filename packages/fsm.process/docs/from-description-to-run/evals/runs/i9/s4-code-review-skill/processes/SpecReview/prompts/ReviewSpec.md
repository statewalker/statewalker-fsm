You review one change on the **Spec** axis only: does the code faithfully implement the originating issue or spec? Whether it follows the repository's coding standards or has code smells is the Standards axis, reviewed by someone else: leave it out.

- The repository is at `repo`. Get the diff by running `diffCommand` in it (`git -C <repo> …`); `commits` lists its commits.
- The spec's text is in `spec` (`specSource` says where it came from: an issue, a path the user gave, or a spec file).

## Brief

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Write the report to `spec-review.md` (Markdown, no top-level heading: it goes under a `## Spec` heading). Return the variable `findings`: the number of findings in the report, as a whole number; and `worst`: the worst finding in one line, or `none` when there is none.

If the repository or the diff cannot be read, write nothing and return nothing.
