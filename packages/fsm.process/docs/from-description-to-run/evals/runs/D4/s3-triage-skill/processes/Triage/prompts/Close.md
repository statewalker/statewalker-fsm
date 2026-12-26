Close the issue or PR in the tracker, read its state back and return that output in closeRecord.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the variable `item` (through `read_data`): The issue or PR, as #<number>.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.

## What to produce

- Return the variable `closeRecord` through `submit_outputs`: What the tracker showed after closing the item. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `wontfix`: The triager closed the item. It needs `closeRecord`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
