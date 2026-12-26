Follow "Checkpoints" in docs/agents/issue-tracker.md. Post one comment on the root ticket: progress.md, then the lines of waiting.md, each as a `Waiting on human:` line. Return the comment's URL.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder with the process documents, the brief templates and the checkouts.
- the variable `rootTicket` (through `read_data`): The root ticket (owner/repo#n), empty when the human named only a list. It may be absent: then go on without it.
- the file `progress.md` (`Read` it): The table of issue, pull request and release per repository, the gate findings fixed, the issues filed and the Waiting on human lines.
- the file `waiting.md` (`Read` it): The Waiting on human list, empty when nothing waits.

## What to produce

- Return the variable `checkpointUrl` through `submit_outputs`: The Progress comment on the root ticket. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointed`: The session posted the Progress comment. It needs `checkpointUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
