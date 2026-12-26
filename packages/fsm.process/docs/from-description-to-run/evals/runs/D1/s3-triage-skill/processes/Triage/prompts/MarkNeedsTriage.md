With the tracker's CLI, put the needs-triage label of labelMapping on the item and remove any other state label. Return the address the tracker prints in markedUrl.

## What to read

- `labelMapping` (a start parameter, through `read_data`): Canonical role name to the tracker's label string; empty when it was not provided.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.

## What to produce

- Return the variable `markedUrl` through `submit_outputs`: The tracker's record of the needs-triage role applied. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `marked`: The triager applied the needs-triage role. It needs `markedUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
