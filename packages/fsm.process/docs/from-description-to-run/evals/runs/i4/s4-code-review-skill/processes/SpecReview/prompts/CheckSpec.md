Review the change in the git repository at `repo` (run `git -C <repo> …`): the diff is `diffCommand`,
the commits are `commits`. Your axis is **Spec** only: does the code faithfully implement the
originating spec? The spec's text is `specText` (from `specSource`). Whether the code follows the
repository's coding standards or has code smells is the other reviewer's axis (Standards): leave it out.

Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the
implementation looks wrong. Quote the spec line for each finding. Under 400 words.

Write the report to `spec-review.md`: no heading of its own (it is placed under `## Spec`), one
finding per bullet, each starting with `(a)`, `(b)` or `(c)` and quoting the spec line with `>`.
When the diff implements the spec fully, write `No findings.`
Set `count` to the number of findings (a number) and `worst` to the worst finding in one line
(`none` when there are none).

If the spec has no readable text (only an image, a link, nothing to check the code against), fail:
write nothing and set no outputs. Do not change the repository.
