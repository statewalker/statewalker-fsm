Map targetState to its label with docs/agents/triage-labels.md, query the open items carrying it and write their count and a one-line summary per item, oldest first. Say so when there are none.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the variable `targetState` (through `read_data`): The state role asked for, recommended, then directed.

## What to produce

- Write the file `list.md`: The items in the state asked about, with their count and a one-line summary each. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `shown`: The triager listed the items in the state. It needs `list.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
