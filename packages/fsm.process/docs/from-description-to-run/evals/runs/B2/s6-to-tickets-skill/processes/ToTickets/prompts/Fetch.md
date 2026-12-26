Fetch what `reference` names and read all of it: the full body, then every comment.

- A path: read the file, relative to `repo` unless it is absolute.
- An issue number or an issue's URL: read it from the tracker with the operations `trackerDoc` describes, on the project it names (for GitHub: `gh issue view <number> -R <project> --json number,title,body,comments`). When `tracker` is `local`, look for the issue's file under `repo`.
- Any other URL: fetch it.

Only read: change nothing in the tracker or in `repo`.

Write `source.md` in this shape, copying the text without summarising it:

```
# <the source's title>

## Body

<the full body>

## Comments

<each comment with its author, oldest first; or: None.>
```

Return the variables:

- `event`: `fetched` once `source.md` is written; `noSource` when the reference does not exist or cannot be read (then write no file).
- `sourceIssue`: the issue's id as its tracker writes it (`#42`), when the reference is an existing issue in the configured tracker; an empty string otherwise.
- `fetchProblem`: with `noSource` only, one sentence naming the reference and why it cannot be read.

When you were sent back, read `source.md` before rewriting it.
