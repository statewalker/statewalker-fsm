File each entry of `problems` in the tracker of its own `repo`.

For each one, first check for a duplicate (`gh issue list -R <repo> --state all --search "<words>"`, then read the likely ones).
When an issue already describes it, do not file it: its entry names that issue with `duplicate` true. Otherwise create it with
`gh issue create -R <repo> --title <title> --body-file <file>`, the body from the entry, and `duplicate` false.

Return `filed`, one entry per problem: `title` exactly as in `problems`, `ref` (`owner/repo#n`), `duplicate`.
