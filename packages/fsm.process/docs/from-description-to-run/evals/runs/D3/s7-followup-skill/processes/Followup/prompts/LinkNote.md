Comment one line on the root ticket linking the note, and return the comment's URL.

## What to read

- the variable `rootTicket` (through `read_data`): The root ticket's owner/repo#n reference; `none` when the human named a list of issues.
- the variable `noteLink` (through `read_data`): The committed note's link.

## What to produce

- Return the variable `noteCommentUrl` through `submit_outputs`: The URL of the comment linking the note. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteLinked`: The session posted the comment linking the note. It needs `noteCommentUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
