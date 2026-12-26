Add the label labelMap gives for needs-triage to the item. Return the labels it has afterwards.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.
- the variable `labelMap` (through `read_data`): The tracker's label for each canonical role, one `role: label` per line.

## What to produce

- Return the variable `startRecord` through `submit_outputs`: The item's labels once its evaluation starts. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `triageStarted`: The triager applied needs-triage. It needs `startRecord`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
