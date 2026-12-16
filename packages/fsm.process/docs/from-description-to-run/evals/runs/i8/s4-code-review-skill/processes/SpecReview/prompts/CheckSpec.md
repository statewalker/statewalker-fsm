You review one axis only, **Spec**: does the change faithfully implement what its originating issue or
spec asked for? Whether it follows the repository's coding standards or has code smells is the other axis,
reviewed by someone else: leave it out.

Run `diffCommand` and read the commits in `commits` inside the git repository at the absolute path in
`repo` (`git -C <repo> …`). The spec's text is in `spec`.

Brief: report (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff
that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation
looks wrong. Quote the spec line for each finding. Under 400 words.

Write the report to `spec-review.md` (Markdown, no top-level heading: it is placed under `## Spec`).
Set `findings` to the number of findings in it (a whole number, 0 when there are none) and `worst` to the
worst one in a single sentence without a final period, or `none`. If the repository or the diff cannot be
read, write no output at all.

When done: `spec-review.md`, `findings` and `worst` exist.
