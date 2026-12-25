Work from the `request` variable: it is what the user asked, with whatever plan, spec or
conversation text they gave.

When `reference` is set, fetch it and read its full body and comments:

- a path (such as `docs/specs/…`): read that file under the codebase folder `repo`;
- an issue number (`7` or `#7`): the issue tracker is the folder in `tracker`; read the issue with
  `tracker --dir <tracker> view <n>` (the `tracker` command is on the PATH; `tracker --dir <tracker> help`
  lists its commands). It prints the issue as JSON, comments included.

If the reference cannot be read (no such file, no such issue, no tracker), write nothing and stop:
the step fails and the user sees why.

Write `context.md`: first `## Request` with the request as given, then, when a reference was read,
`## Reference: <the reference>` with its full body and then every comment (author and text). State
only what the request and the reference hold.

Return the variable `parentIssue`: the issue number as a bare string of digits (`"7"`) when the
reference was an issue, else an empty string `""`.

When done, `context.md` exists and `parentIssue` is returned.
