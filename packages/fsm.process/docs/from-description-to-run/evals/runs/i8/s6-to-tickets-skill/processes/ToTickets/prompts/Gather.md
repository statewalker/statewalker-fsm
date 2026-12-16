Gather what is to be broken into tickets.

- `plan` holds the plan or the conversation so far (it may be empty).
- `reference`, when given, is either a path of a spec inside the repository at `repo`, or an issue on the
  tracker at `trackerDir` (`#12` or `12`; run `node <trackerDir>/tracker.mjs` for its commands, `view <n>`
  shows an issue with its comments). Fetch it and read its full body and all its comments. Only read:
  change nothing in the repository or on the tracker.

Write `context.md`: first `# Plan` with the plan as given, then, when there is a reference,
`# Reference: <the reference>` with its full body and, for an issue, `## Comments` with every comment.

Set `parentIssue` to the issue's number (digits only) when the reference was an issue, else `none`.

When the reference is given but cannot be found or read, write nothing and set nothing.
