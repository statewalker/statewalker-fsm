Claim the issue as docs/agents/issue-tracker.md in the workspace defines, and return the claim's URL.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- the variable `issue` (through `read_data`): The issue being worked on.

## What to produce

- Return the variable `claimUrl` through `submit_outputs`: The claim's URL on the issue. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `claimed`: The session claimed the issue. It needs `claimUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
