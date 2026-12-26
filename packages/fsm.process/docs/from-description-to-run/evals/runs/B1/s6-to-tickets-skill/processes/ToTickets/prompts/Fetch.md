Read the thing the variable `reference` points to, in full: its whole body and every comment. It is one of:

- a path: a file, relative to the repository folder `repo` unless it is absolute;
- an issue number, or the URL of an issue on the configured tracker: `tracker.doc` (a path) says how to read an issue with its comments, and `tracker.project` is the project to name in every command;
- any other URL: fetch the page.

Only read. Change nothing in the repository and nothing on the tracker.

Write `source.md` in this shape, copying the text and leaving nothing out or summarised:

```
# <title of the reference>

## Body

<the full body>

## Comments

<each comment with its author, oldest first; "None" when there are none>
```

Return the variables:

- `event`: `fetched`, or `unreadable` when the reference cannot be read (it does not exist, or access is refused).
- `kind`: `trackerIssue` when the reference is an existing issue of the configured tracker, `document` for anything else.
- `parentIssue`: that issue's identifier as the tracker writes it (`#42`, `ENG-42`); `""` for a document.
- `readProblem`: only when `unreadable`: one sentence saying why. Then write no `source.md`.

When sent back with a reason starting with "Check:", read `source.md` before rewriting it.
