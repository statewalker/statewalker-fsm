Post `comment.md` as a comment on the item, with its text unchanged.

The `item` variable gives the number and whether it is an issue or a PR; the `tracker` variable names
the repository. Use the tracker's CLI, passing the file as the body (for GitHub:
`gh issue comment <number> --repo <repo> --body-file comment.md`, or `gh pr comment` for a PR).

Read the item's comments first: when this exact text is already there, do not post it again; return
that comment's reference.

Return `event`: `posted` with `ref`, the comment's id or URL; or `failed` when the tracker refused
it.
