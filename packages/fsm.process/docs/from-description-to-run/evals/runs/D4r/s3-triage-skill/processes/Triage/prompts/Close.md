Close the item on the tracker, without a further comment. Return what the command printed.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.

## What to produce

- Return the variable `closeRecord` through `submit_outputs`: The tracker's output on closing the item. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `wontfix`: The triager closed the item. It needs `closeRecord`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
