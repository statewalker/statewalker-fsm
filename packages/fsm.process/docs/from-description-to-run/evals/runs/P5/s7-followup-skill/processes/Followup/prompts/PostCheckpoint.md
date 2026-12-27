Comment the text of progress.md, unchanged, on the root ticket and return the address of the comment.

## What to read

- the file `progress.md` (`Read` it): The checkpoint comment.
- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n) the human named; blank when they named only a list of issues.

## What to produce

- Return the variable `checkpointUrl` through `submit_outputs`: The address of the checkpoint comment. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointed`: The session posted the checkpoint. It needs `checkpointUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
