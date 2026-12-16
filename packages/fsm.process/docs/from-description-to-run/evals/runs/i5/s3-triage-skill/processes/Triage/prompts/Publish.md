Apply the decided outcome of `item` on the tracker (the folder in `tracker`) and the codebase (the folder in `repo`).
Edit `issues/<n>.json` with `Bash` or `Write`, keeping its JSON valid:

1. `labels`: exactly one category label (`category`) and one state label (`finalState`), with the label strings from
   `config.json` `labels`; remove every other triage role label; keep labels that are not triage roles.
2. When `comment.md` exists and `commentKind` is not `roleOnly`, append it to `comments` as
   `{ "author": "triage-bot", "date": "<today, YYYY-MM-DD>", "body": <comment.md verbatim> }`.
3. When `finalState` is `wontfix`, set `state` to `closed`.
4. When `outOfScopeFile` is set, write `out-of-scope.md` to `<repo>/.out-of-scope/<outOfScopeFile>` (replace the file
   if it exists: the draft already merged it).

Write `actions.md`: one line per change (`- labels: …`, `- comment: …`, `- closed` or `- left open`, `- repo: …`). Set
`published` to one line: `<item>: <category> / <finalState>`. If the item file is missing, fail: write nothing.
