Read the input variables with `read_data`, then fetch what `reference` names and read all of it.

- A path: read the file (a relative path is relative to `codebase`).
- An issue number or an issue's URL: read its whole body and every comment from the tracker `tracker`, with the operations of the tracker doc at `trackerDoc` when it is given. With GitHub, name the repository in every command: `gh issue view <n> -R <trackerProject> --json number,title,body,comments`.
- Any other URL: fetch the page.

Only read: change nothing on the tracker, in the file or in the codebase.

Write `reference.md` in this shape, the text as it is, not summarised:

```
# <the reference's title>

## Body

<the full body>

## Comments

<each comment with its author, or "None.">
```

Return the variable `sourceIssue`: when the reference is an existing issue of `trackerProject`, its identifier as the tracker writes it in text (`#12`); otherwise an empty string (a file, a page, an issue of another project).

Return `event`: `fetched` once `reference.md` holds the text; `noMaterial` when the reference cannot be read (no such file, issue or page), writing nothing.
