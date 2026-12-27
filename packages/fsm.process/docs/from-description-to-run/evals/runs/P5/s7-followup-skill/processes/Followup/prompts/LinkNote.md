Comment one line on the root ticket linking the note, and return the address of the comment.

## What to read

- the variable `noteUrl` (through `read_data`): The address of the committed note.
- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n) the human named; blank when they named only a list of issues.

## What to produce

- Return the variable `noteCommentUrl` through `submit_outputs`: The address of the comment linking the note. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `noteLinked`: The session linked the note. It needs `noteCommentUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
