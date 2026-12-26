Post progress.md, unchanged, as a comment on rootTicket.

## What to read

- the file `progress.md` (`Read` it): The checkpoint: a `Progress:` line, the issue, pull request and release table, and `Waiting on human:` lines.
- the variable `rootTicket` (through `read_data`): The root ticket, owner/repo#n; empty when the human named only a list. It may be absent: then go on without it.

## What to produce

- Return the variable `progressUrl` through `submit_outputs`: The checkpoint comment's address. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointed`: The session posted the checkpoint. It needs `progressUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
