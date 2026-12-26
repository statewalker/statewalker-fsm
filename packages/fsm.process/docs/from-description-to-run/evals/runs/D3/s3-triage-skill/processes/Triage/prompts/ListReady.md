Read the tracker config in the repository, query the tracker for open items with the ready-for-agent label (PRs too when in scope), and write ready.md: the count, then one summary line per item, oldest first. Say so when there are none.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the project repository.
- `trackerConfig` (a start parameter, through `read_data`): The issue-tracker config, a path in the repository: the tracker, whether external PRs are in scope, who is external, how a bare #42 resolves.
- `roleLabels` (a start parameter, through `read_data`): The label string the tracker uses for each canonical role name.

## What to produce

- Write the file `ready.md`: The items ready for agents, with a count and a one-line summary each. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `listed`: The agent listed the items ready for agents. It needs `ready.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, with its issues and pull requests. is reached with the `gh` command (Bash).
