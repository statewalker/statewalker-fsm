Fetch what `reference` points at, and read its full body and every comment.

- An issue number or an issue's URL: read it from the tracker, as the tracker doc at `trackerDoc`
  says (Read it first when the path is not empty). Name the project in every command (on GitHub:
  `gh issue view <number> -R <project> --comments`).
- Another URL: WebFetch it.
- A path: Read it; a relative one starts at `repo`.

Only read: change nothing on the tracker or in the codebase.

Write `reference.md`: the title as a `#` heading, then a section `## Body` with the full text, and a
section `## Comments` with every comment, its author named ("None." when there are none). Copy the
texts; do not summarize them.

Return the variable `sourceIssue`: the issue's identifier (`#12`) when the reference is an existing
issue on the tracker, otherwise an empty string. Return `event`: `fetched` once `reference.md` is
written, or `noSource` when nothing can be found at the reference (write no file then).
