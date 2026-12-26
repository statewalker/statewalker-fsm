Query the tracker for the items the request asks for, by their mapped labels, and write one line per item: number, title, one-line summary. Say so when there are none.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `labelMap` (through `read_data`): The tracker's label for each canonical role, one `role: label` per line.

## What to produce

- Write the file `listing.md`: The items the maintainer's question asks for, one line each. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `listed`: The triager wrote the listing. It needs `listing.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
