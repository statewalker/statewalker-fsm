Post checkpoint.md unchanged as a comment on rootTicket and return the comment's URL.

## What to read

- the variable `rootTicket` (through `read_data`): The root ticket as owner/repo#n, or `none` when the human named only a list.
- the file `checkpoint.md` (`Read` it): The checkpoint comment: `Progress:` with the issue, pull request and release table, and the `Waiting on human:` lines.

## What to produce

- Return the variable `checkpointUrl` through `submit_outputs`: The posted checkpoint comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointed`: The session posted the checkpoint. It needs `checkpointUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
