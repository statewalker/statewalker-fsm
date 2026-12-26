Post on the root ticket a comment starting `Progress:` with the issue table, and a `Waiting on human:` line for each item of the waiting list, as docs/agents/issue-tracker.md, "Checkpoints", in the workspace asks. Return the comment's URL.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- the variable `rootTicket` (through `read_data`): The root ticket's owner/repo#n reference; `none` when the human named a list of issues.
- the variable `issueTable` (through `read_data`): A Markdown table of issue, pull request and release.
- the variable `waitingList` (through `read_data`): The numbered list of what waits on the human, each with its exact steps, or `none`.

## What to produce

- Return the variable `checkpointUrl` through `submit_outputs`: The Progress comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointed`: The session posted the Progress comment. It needs `checkpointUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
