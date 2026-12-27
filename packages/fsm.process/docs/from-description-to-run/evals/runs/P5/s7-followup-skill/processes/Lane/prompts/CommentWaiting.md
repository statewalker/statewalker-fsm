Comment on the issue one line "Waiting on human: <step>" per step of waitingStep, unchanged. Return the address of the comment.

## What to read

- the variable `waitingStep` (through `read_data`): What the human must do for the issue, one step per line.
- the variable `ticket` (through `read_data`): The issue being worked, owner/repo#n.

## What to produce

- Return the variable `waitingUrl` through `submit_outputs`: The address of the waiting comment. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `waitCommented`: The lane commented the waiting steps on the issue. It needs `waitingUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
