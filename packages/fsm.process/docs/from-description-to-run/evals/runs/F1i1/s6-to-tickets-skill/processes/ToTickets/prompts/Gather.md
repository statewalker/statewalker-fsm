Gather the source material the tickets will be cut from.

Work from what is already in the conversation (`conversation`), and from `pasted` when the user
pasted content. When `workingReference` is not empty, fetch it (a spec path, an issue number or an
issue URL; the tracker's `doc` says how to read issues) and read its full body and all its comments.

Write `source-context.md`: a heading `## Source` with the material in full, and, when you fetched a
reference, a heading `## Comments` with its comments (write `None` when it has none). Return `event`:
`gathered`, and `sourceIssue`: the reference of the existing tracker issue the source came from, or
an empty string when it did not come from an issue.

When the reference cannot be read, or there is no source material at all, do not guess its content:
return `event`: `unreadable` and `problem`, saying what could not be read and why.
