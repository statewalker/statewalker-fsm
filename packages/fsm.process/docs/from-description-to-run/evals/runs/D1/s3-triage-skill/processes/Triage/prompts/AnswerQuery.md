Read the issue-tracker config in repo, query the tracker for what the request asks, using labelMapping for the label strings, and write one line per item: its number, title and a short summary. Say so when there are none.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- `labelMapping` (a start parameter, through `read_data`): Canonical role name to the tracker's label string; empty when it was not provided.

## What to produce

- Write the file `matches.md`: The items the maintainer's query asked for, one line each. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `listed`: The triager's answer to the query passed the check. It needs `matches.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
