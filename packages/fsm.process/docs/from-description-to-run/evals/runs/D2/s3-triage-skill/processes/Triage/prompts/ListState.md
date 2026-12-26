Query the tracker for the open items carrying the label that labels gives for state, and write list.md: one line per item, or that there are none.

## What to read

- `request` (a start parameter, through `read_data`): What the maintainer wants, in natural language.
- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the variable `state` (through `read_data`): The state role to move the item to (or the state a list is asked for).
- the variable `labels` (through `read_data`): Each canonical role name with its label string in the tracker.

## What to produce

- Write the file `list.md`: The items in the asked state. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `shown`: The agent's list of the asked state passed the check. It needs `list.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker, reached with the CLI its config names (gh). is reached with the `gh` command (Bash).
