Fetch what `reference` names and copy it in full to `reference.md`. Change nothing in the tracker or in the codebase.

- An issue number, or the URL of an issue of `project`: read its body and all its comments with the
  tracker's CLI, naming the project in every command (on GitHub:
  `gh issue view <n> -R <project> --json number,title,body,comments`). When `trackerDoc` is not
  empty, Read it first: it says how this tracker is read.
- A path: Read that file. A relative path starts in the `codebase` folder.
- Any other URL: WebFetch it.

Write `reference.md` with the heading `# Body` and, under it, the title and the full text, word for
word. For an issue, add the heading `# Comments` with every comment and its author ("None" when there
are none).

Return the variables:

- `event`: `fetched` when you read it in full, `unreadable` when you could not (no such issue or file,
  no access, an error).
- `sourceIssue`: for an issue of `project`, its number or key without `#` (`42`); otherwise an empty string.
- `problem`: only with `unreadable`, one sentence for the user: what could not be read, and why. Write
  no `reference.md` then, and guess nothing of its content.
